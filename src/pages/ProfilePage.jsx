import React, { useState, useEffect } from 'react';
import styles from './ProfilePage.module.css';
import { useAuth } from '../app/context/AuthContext';
import { UserIcon, LogoutIcon } from '../icons';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  
  // Используем username как фолбэк, если display_name (name) не задан
  const displayName = user.display_name || user.username;
  
  const [formData, setFormData] = useState({
    username: displayName,
    email: user.email,
    bio: user.bio || '' // Bio может не быть на бэкенде
  });

  // Обновляем форму, если user загрузился чуть позже
  useEffect(() => {
    if (user) {
        setFormData({
            username: user.display_name || user.username,
            email: user.email,
            bio: user.bio || ''
        });
    }
  }, [user]);

  const handleChange = (e) => {
    const { id, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [id]: value
    }));
  };

  return (
    <div className={styles.container}>
      <div className={styles.profileCard}>
        <div className={styles.header}>
          <div className={styles.avatar}>
            <UserIcon className={styles.avatarIcon} />
          </div>
          <div className={styles.userInfo}>
            <h2 className={styles.name}>{displayName}</h2>
            <p className={styles.email}>{user.email}</p>
          </div>
        </div>
        <div className={styles.form}>
          <div className={styles.formGroup}>
            <label htmlFor="username">Display Name</label>
            <input 
              type="text" 
              id="username" 
              value={formData.username} 
              onChange={handleChange}
            />
          </div>
          <div className={styles.formGroup}>
            <label htmlFor="email">Email Address</label>
            <input 
              type="email" 
              id="email" 
              value={formData.email} 
              onChange={handleChange}
              disabled // Email обычно менять сложнее
            />
          </div>
          <div className={styles.formGroup}>
            <label htmlFor="bio">Bio</label>
            <textarea 
              id="bio" 
              rows="4" 
              value={formData.bio}
              onChange={handleChange}
              placeholder="Tell us about yourself..."
            />
          </div>
          <div className={styles.actions}>
            <button className={styles.logoutButton} onClick={logout}>
              <LogoutIcon className={styles.btnIcon} />
              Log Out
            </button>
            <button className={styles.saveButton}>Save Changes</button>
          </div>
        </div>
      </div>
    </div>
  );
}