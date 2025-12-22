import React, { useState, useEffect, useRef, useCallback } from 'react';
import BoardView from '../features/boards/components/BoardView';
import ControlPanel from '../features/boards/components/ControlPanel';
import PatternPanel from '../features/boards/components/PatternPanel';
import Footer from '../features/boards/components/Footer';
import SavePatternModal from '../features/boards/components/SavePatternModal';
import useBoardState from '../features/boards/hooks/useBoardState';
import { usePattern } from '../app/context/PatternContext';
import { boardsApi } from '../features/boards/api';
import { useAuth } from '../app/context/AuthContext';
import { useNavigate } from 'react-router-dom';

const BOARD_ID = "1";

const mainStyles = {
  display: 'grid',
  gridTemplateColumns: '220px 1fr 280px',
  gap: '20px',
  padding: '20px',
  height: '100%',
  overflow: 'hidden'
};

const pageContainerStyles = {
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
};

export default function MainPage() {
  const [boardSize, setBoardSize] = useState({ width: 50, height: 30 });
  const [showSaveModal, setShowSaveModal] = useState(false);
  const { selectedPattern, setSelectedPattern } = usePattern();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Используем фиксированные начальные значения, чтобы не вызывать перезагрузку при изменении boardSize
  const { state, patchCells, control, setSpeed, resize } = useBoardState(
    BOARD_ID,
    { initialWidth: 50, initialHeight: 30 }
  );

  // Синхронизируем boardSize с state только при первой загрузке
  const isInitialLoad = useRef(true);
  
  const [speed, setLocalSpeed] = useState(300);

  const handleResize = useCallback(async (widthStep, heightStep) => {
    const newWidth = Math.max(10, boardSize.width + widthStep);
    const newHeight = Math.max(10, boardSize.height + heightStep);
    setBoardSize({ width: newWidth, height: newHeight });
    await resize(newWidth, newHeight);
  }, [boardSize.width, boardSize.height, resize]);

  const handleSetSize = useCallback(async (newWidth, newHeight) => {
    const w = Math.max(10, newWidth);
    const h = Math.max(10, newHeight);
    setBoardSize({ width: w, height: h });
    await resize(w, h);
    // resize обновит state и сохранит на сервер
  }, [resize]);
  
  useEffect(() => {
    if (state && isInitialLoad.current) {
      // При первой загрузке синхронизируем boardSize с размером с сервера
      setBoardSize({ width: state.width, height: state.height });
      isInitialLoad.current = false;
    }
    // После первой загрузки НЕ синхронизируем обратно, чтобы не перезаписывать локальные изменения
  }, [state?.width, state?.height]);

  useEffect(() => {
    if (selectedPattern && state) {
      // selectedPattern может быть массивом клеток или объектом с configuration_data
      let patternData = selectedPattern;
      let patternWidth = null;
      let patternHeight = null;
      
      // Проверяем, является ли selectedPattern объектом с configuration_data
      if (selectedPattern.configuration_data) {
        patternData = selectedPattern.configuration_data.alive_cells || [];
        patternWidth = selectedPattern.configuration_data.width;
        patternHeight = selectedPattern.configuration_data.height;
      }
      
      // Сбрасываем паттерн из контекста сразу, чтобы избежать повторного применения
      setSelectedPattern(null);
      
      // Сначала делаем reset
      control('reset');
      
      // Затем применяем паттерн с правильной последовательностью
      const applyPattern = async () => {
        // Ждем завершения reset (минимум 200ms)
        await new Promise(resolve => setTimeout(resolve, 200));
        
        // Если нужно изменить размер, делаем это
        if (patternWidth && patternHeight) {
          await handleSetSize(patternWidth, patternHeight);
          // Ждем завершения resize
          await new Promise(resolve => setTimeout(resolve, 300));
        } else {
          // Иначе вычисляем размер на основе клеток
          let maxX = 0;
          let maxY = 0;
          patternData.forEach(p => {
            if (p.x > maxX) maxX = p.x;
            if (p.y > maxY) maxY = p.y;
          });

          const requiredW = Math.max(50, maxX + 10);
          const requiredH = Math.max(30, maxY + 10);

          if (requiredW > boardSize.width || requiredH > boardSize.height) {
            await handleSetSize(requiredW, requiredH);
            // Ждем завершения resize
            await new Promise(resolve => setTimeout(resolve, 300));
          }
        }
        
        // Теперь применяем паттерн
        const patch = patternData.map(cell => ({ ...cell, value: 1 }));
        patchCells(patch);
      };
      
      applyPattern().catch(err => {
        console.error('Failed to apply pattern', err);
      });
    }
  }, [selectedPattern, state, patchCells, control, setSelectedPattern, boardSize.width, boardSize.height, handleSetSize]);

  const onSpeedChange = (e) => {
    const v = Number(e.target.value);
    setLocalSpeed(v);
    setSpeed(1050 - v);
  };

  const handleSavePatternClick = () => {
    if (!user) {
      alert("You must be logged in to save patterns!");
      navigate('/login');
      return;
    }

    if (!state || !state.cells || state.cells.length === 0) {
      alert("Board is empty!");
      return;
    }

    const aliveCells = state.cells
      .filter(c => c.value === 1)
      .map(c => ({ x: c.x, y: c.y }));

    if (aliveCells.length === 0) {
      alert("Board is empty!");
      return;
    }

    setShowSaveModal(true);
  };

  const handleSavePattern = async (formData) => {
    if (!state || !state.cells || state.cells.length === 0) {
      alert("Board is empty!");
      return;
    }

    // Подготовка данных для бэкенда (схема PatternCreate)
    const aliveCells = state.cells
      .filter(c => c.value === 1)
      .map(c => ({ x: c.x, y: c.y }));

    if (aliveCells.length === 0) {
      alert("Board is empty!");
      return;
    }

    // Используем размер из state, если он есть, иначе из boardSize
    const patternWidth = state?.width || boardSize.width;
    const patternHeight = state?.height || boardSize.height;

    const payload = {
      name: formData.name.trim(),
      description: formData.description && formData.description.trim() ? formData.description.trim() : undefined,
      is_public: formData.is_public,
      configuration_data: {
        width: patternWidth,
        height: patternHeight,
        alive_cells: aliveCells,
        ruleset: {
            birth: [3],
            survival: [2, 3]
        }
      }
    };

    try {
      await boardsApi.createPattern(payload);
      setShowSaveModal(false);
      if (formData.is_public) {
        alert("Pattern saved and published successfully! Check the Community tab.");
      } else {
        alert("Pattern saved privately! You can find it in your saved patterns.");
      }
    } catch (error) {
      console.error("Failed to save pattern", error);
      let errorMessage = "Failed to save pattern.";
      if (error.response?.data?.detail) {
        const details = error.response.data.detail;
        if (Array.isArray(details)) {
          const messages = details.map(d => d.msg || d.message || JSON.stringify(d)).join('\n');
          errorMessage = `Validation error:\n${messages}`;
        } else if (typeof details === 'string') {
          errorMessage = details;
        } else {
          errorMessage = JSON.stringify(details);
        }
      } else if (error.message) {
        errorMessage = error.message;
      }
      alert(errorMessage);
    }
  };

  return (
    <div style={pageContainerStyles}>
      <div style={mainStyles}>
        <PatternPanel control={control} onSave={handleSavePatternClick} />
        <BoardView
          cols={boardSize.width}
          rows={boardSize.height}
          state={state}
          patchCells={patchCells}
        />
        <ControlPanel
          state={state}
          speed={speed}
          onSpeedChange={onSpeedChange}
          onResize={handleResize}
          onSetSize={handleSetSize}
        />
      </div>
      <Footer control={control} />
      <SavePatternModal
        isOpen={showSaveModal}
        onClose={() => setShowSaveModal(false)}
        onSave={handleSavePattern}
      />
    </div>
  );
}