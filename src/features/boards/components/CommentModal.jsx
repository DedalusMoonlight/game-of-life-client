import React, { useState } from 'react';
import styles from './CommentModal.module.css';
import { CloseIcon, UserIcon } from '../../../icons';

export default function CommentModal({ post, onClose }) {
  const [comments, setComments] = useState(post.comments || []);
  const [newComment, setNewComment] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (newComment.trim() === '') return;

    const commentToAdd = {
      id: `c${Date.now()}`,
      user: { name: 'You', avatar: '👤' },
      text: newComment,
    };
    setComments([...comments, commentToAdd]);
    setNewComment('');
  };

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h3>Comments on "{post.title}"</h3>
          <button className={styles.closeButton} onClick={onClose}>
            <CloseIcon className={styles.icon} />
          </button>
        </div>
        <div className={styles.commentList}>
          {comments.map(comment => (
            <div key={comment.id} className={styles.comment}>
              <span className={styles.commentAvatar}>
                 {comment.user.avatar.length < 5 ? comment.user.avatar : <UserIcon className={styles.icon} />}
              </span>
              <div className={styles.commentBody}>
                <span className={styles.commentUser}>{comment.user.name}</span>
                <p className={styles.commentText}>{comment.text}</p>
              </div>
            </div>
          ))}
          {comments.length === 0 && <p className={styles.noComments}>No comments yet.</p>}
        </div>
        <form className={styles.commentForm} onSubmit={handleSubmit}>
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Write a comment..."
          />
          <button type="submit">Post</button>
        </form>
      </div>
    </div>
  );
}