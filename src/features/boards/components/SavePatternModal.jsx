import React, { useState } from 'react';
import styles from './SavePatternModal.module.css';

export default function SavePatternModal({ isOpen, onClose, onSave }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      alert('Please enter a name for your pattern');
      return;
    }
    if (trimmedName.length < 3) {
      alert('Pattern name must be at least 3 characters long');
      return;
    }
    onSave({
      name: trimmedName,
      description: description.trim() || null,
      is_public: isPublic,
    });
    // Сбрасываем форму
    setName('');
    setDescription('');
    setIsPublic(false);
  };

  const handleCancel = () => {
    setName('');
    setDescription('');
    setIsPublic(false);
    onClose();
  };

  return (
    <div className={styles.backdrop} onClick={handleCancel}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h2 className={styles.title}>Save Pattern</h2>
        <form onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor="pattern-name">Name *</label>
            <input
              id="pattern-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter pattern name (min 3 characters)"
              required
              minLength={3}
              autoFocus
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="pattern-description">Description</label>
            <textarea
              id="pattern-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter pattern description (optional)"
              rows={3}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
              />
              <span>Publish to Community Feed</span>
            </label>
            <p className={styles.helpText}>
              {isPublic 
                ? 'Pattern will be visible to everyone in the Community Feed'
                : 'Pattern will be saved privately. You can publish it later from your saved patterns.'}
            </p>
          </div>
          <div className={styles.actions}>
            <button type="button" onClick={handleCancel} className={styles.cancelButton}>
              Cancel
            </button>
            <button type="submit" className={styles.saveButton}>
              Save Pattern
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

