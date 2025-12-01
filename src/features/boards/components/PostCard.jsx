import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './PostCard.module.css';
import { usePattern } from '../../../app/context/PatternContext';
import { LikeIcon, CommentIcon, UserIcon } from '../../../icons';

export default function PostCard({ post, onOpenComments }) {
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likes);
  const navigate = useNavigate();
  const { setSelectedPattern } = usePattern();

  const handleLike = () => {
    setIsLiked(!isLiked);
    setLikeCount(isLiked ? likeCount - 1 : likeCount + 1);
  };

  const handleViewPattern = () => {
    setSelectedPattern(post.patternData);
    navigate('/game');
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.avatar}>
          {/* Логика отображения: если эмодзи короткий - показываем, иначе иконка */}
          {post.author.avatar && post.author.avatar.length < 5 ? (
            post.author.avatar
          ) : (
            <UserIcon className={styles.icon} /> // Используем стиль icon (24px) или можно добавить свой класс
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
          <span>{post.comments.length}</span>
        </button>
        <button className={`${styles.actionButton} ${styles.viewButton}`} onClick={handleViewPattern}>
          View Pattern
        </button>
      </div>
    </div>
  );
}