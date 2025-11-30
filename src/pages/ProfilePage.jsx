import React, { useState } from 'react';
import styles from './ProfilePage.module.css';
import { useAuth } from '../app/context/AuthContext';
import { UserIcon, LogoutIcon } from '../icons';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  
  const [formData, setFormData] = useState({
    username: user.username || user.name,
    email: user.email,
    bio: user.bio
  });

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
            <h2 className={styles.name}>{user.name}</h2>
            <p className={styles.email}>{user.email}</p>
          </div>
        </div>
        <div className={styles.form}>
          <div className={styles.formGroup}>
            <label htmlFor="username">Username</label>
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
            />
          </div>
          <div className={styles.formGroup}>
            <label htmlFor="bio">Bio</label>
            <textarea 
              id="bio" 
              rows="4" 
              value={formData.bio}
              onChange={handleChange}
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