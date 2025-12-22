import React, { useState, useEffect, useCallback } from 'react';
import styles from './MyPatternsPage.module.css';
import { boardsApi } from '../features/boards/api';
import { useAuth } from '../app/context/AuthContext';
import { usePattern } from '../app/context/PatternContext';
import { useNavigate } from 'react-router-dom';

export default function MyPatternsPage() {
  const [patterns, setPatterns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all', 'private', 'public'
  const { user } = useAuth();
  const { setSelectedPattern } = usePattern();
  const navigate = useNavigate();

  const fetchPatterns = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await boardsApi.getMyPatterns(true);
      setPatterns(data);
    } catch (error) {
      console.error("Failed to fetch my patterns", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchPatterns();
  }, [fetchPatterns]);

  const handleLoadPattern = (pattern) => {
    // Передаем весь паттерн с configuration_data, чтобы можно было использовать сохраненный размер
    setSelectedPattern(pattern);
    navigate('/game');
  };

  const handlePublish = async (patternId) => {
    if (!confirm('Publish this pattern to the Community Feed?')) {
      return;
    }

    try {
      await boardsApi.publishPattern(patternId);
      alert('Pattern published successfully!');
      fetchPatterns(); // Обновляем список
    } catch (error) {
      console.error("Failed to publish pattern", error);
      alert('Failed to publish pattern. See console for details.');
    }
  };

  const handleDelete = async (patternId) => {
    if (!confirm('Are you sure you want to delete this pattern?')) {
      return;
    }

    try {
      await boardsApi.deletePattern(patternId);
      alert('Pattern deleted successfully!');
      fetchPatterns(); // Обновляем список
    } catch (error) {
      console.error("Failed to delete pattern", error);
      alert('Failed to delete pattern. See console for details.');
    }
  };

  const filteredPatterns = patterns.filter(pattern => {
    if (filter === 'private') return !pattern.is_public;
    if (filter === 'public') return pattern.is_public;
    return true; // 'all'
  });

  if (!user) {
    return (
      <div className={styles.container}>
        <div className={styles.emptyState}>
          <p>Please log in to view your saved patterns.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className={styles.container}>Loading your patterns...</div>;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>My Patterns</h2>
        <div className={styles.filterControls}>
          <label>Filter:</label>
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="all">All Patterns</option>
            <option value="private">Private Only</option>
            <option value="public">Public Only</option>
          </select>
        </div>
      </div>
      {filteredPatterns.length === 0 ? (
        <div className={styles.emptyState}>
          <p>No patterns found. Create a pattern on the Game page!</p>
        </div>
      ) : (
        <div className={styles.patternsGrid}>
          {filteredPatterns.map(pattern => (
            <div key={pattern.pattern_id} className={styles.patternCard}>
              <div className={styles.patternHeader}>
                <h3 className={styles.patternName}>{pattern.name}</h3>
                <span className={styles.badge}>
                  {pattern.is_public ? 'Public' : 'Private'}
                </span>
              </div>
              {pattern.description && (
                <p className={styles.patternDescription}>{pattern.description}</p>
              )}
              <div className={styles.patternStats}>
                <span>❤️ {pattern.likes_count || 0}</span>
                <span>💬 {pattern.comments_count || 0}</span>
                <span>📅 {new Date(pattern.created_at).toLocaleDateString()}</span>
              </div>
              <div className={styles.patternActions}>
                <button 
                  className={styles.actionButton}
                  onClick={() => handleLoadPattern(pattern)}
                >
                  Load
                </button>
                {!pattern.is_public && (
                  <button 
                    className={styles.actionButton}
                    onClick={() => handlePublish(pattern.pattern_id)}
                  >
                    Publish
                  </button>
                )}
                <button 
                  className={styles.deleteButton}
                  onClick={() => handleDelete(pattern.pattern_id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

