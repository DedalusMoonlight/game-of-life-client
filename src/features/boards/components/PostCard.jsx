import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './PostCard.module.css';
import { usePattern } from '../../../app/context/PatternContext';
import { LikeIcon, CommentIcon, UserIcon } from '../../../icons'; // Исправлен путь (3 уровня)
import { boardsApi } from '../api';
import { useAuth } from '../../../app/context/AuthContext';

export default function PostCard({ post, onOpenComments }) {
  const [isLiked, setIsLiked] = useState(post.is_liked || false);
  const [likeCount, setLikeCount] = useState(post.likes || 0);
  const navigate = useNavigate();
  const { setSelectedPattern } = usePattern();
  const { user } = useAuth();

  const handleLike = async () => {
    if (!user) {
        alert("Please login to like patterns");
        return;
    }

    // Оптимистичное обновление UI
    const prevLiked = isLiked;
    const prevCount = likeCount;
    
    setIsLiked(!isLiked);
    setLikeCount(isLiked ? likeCount - 1 : likeCount + 1);

    try {
      const result = await boardsApi.toggleLike(post.id);
      // Обновляем из ответа сервера для синхронизации
      if (result) {
        setIsLiked(result.is_liked);
        setLikeCount(result.likes_count);
      }
    } catch (error) {
      // Откат при ошибке
      console.error("Failed to like", error);
      setIsLiked(prevLiked);
      setLikeCount(prevCount);
    }
  };

  const handleViewPattern = () => {
    // Передаем объект с configuration_data для сохранения размера
    setSelectedPattern({
      configuration_data: {
        width: post.patternWidth || 50,
        height: post.patternHeight || 30,
        alive_cells: post.patternData || []
      }
    });
    navigate('/game');
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.avatar}>
          {post.author.avatar && post.author.avatar.length < 5 ? (
            post.author.avatar
          ) : (
            <UserIcon className={styles.icon} /> 
          )}
        </span>
        <span className={styles.authorName}>{post.author.name}</span>
      </div>
      <div className={styles.content}>
        <h3 className={styles.title}>{post.title}</h3>
        <p className={styles.description}>{post.description}</p>
      </div>
      <div className={styles.actions}>
        <button className={styles.actionButton} onClick={handleLike}>
          <LikeIcon className={`${styles.icon} ${isLiked ? styles.liked : ''}`} />
          <span>{likeCount}</span>
        </button>
        <button className={styles.actionButton} onClick={() => onOpenComments(post)}>
          <CommentIcon className={styles.icon} />
          <span>{post.commentsCount || post.comments?.length || 0}</span>
        </button>
        <button className={`${styles.actionButton} ${styles.viewButton}`} onClick={handleViewPattern}>
          View Pattern
        </button>
      </div>
    </div>
  );
}