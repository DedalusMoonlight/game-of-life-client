import React, { useState, useEffect, useCallback } from 'react';
import styles from './CommentModal.module.css';
import { boardsApi } from '../api';
import { useAuth } from '../../../app/context/AuthContext';
import useWebSocket from '../../../shared/hooks/useWebSocket';

export default function CommentModal({ post, onClose }) {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();

  const fetchComments = useCallback(async () => {
    if (!post?.id) return;
    try {
      setLoading(true);
      const data = await boardsApi.getComments(post.id);
      setComments(data);
    } catch (error) {
      console.error('Failed to fetch comments', error);
    } finally {
      setLoading(false);
    }
  }, [post?.id]);

  // WebSocket для синхронизации комментариев в реальном времени
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = import.meta.env.VITE_API_URL?.replace(/^https?:\/\//, '') || 'localhost:8000';
  const wsHost = host.replace(/\/api\/?$/, '');
  const wsUrl = `${protocol}//${wsHost}/api/realtime/chat?chat_type=global`;

  const handleWebSocketMessage = useCallback((msg) => {
    if (msg.type === 'pattern_comment_new' && msg.payload && msg.payload.pattern_id === post?.id) {
      // Добавляем новый комментарий в список
      setComments((prev) => {
        // Проверяем, нет ли уже такого комментария
        const exists = prev.some(c => c.message_id === msg.payload.comment.message_id);
        if (exists) return prev;
        return [...prev, {
          message_id: msg.payload.comment.message_id,
          pattern_id: msg.payload.comment.pattern_id,
          author_id: msg.payload.comment.author_id,
          author: msg.payload.comment.author,
          content: msg.payload.comment.content,
          created_at: msg.payload.comment.created_at,
        }];
      });
    }
  }, [post?.id]);

  useWebSocket({
    url: wsUrl,
    onMessage: handleWebSocketMessage,
    reconnect: true,
  });

  useEffect(() => {
    if (post?.id) {
      fetchComments();
      // Обновляем комментарии каждые 10 секунд для синхронизации (реже, так как есть WebSocket)
      const interval = setInterval(fetchComments, 10000);
      return () => clearInterval(interval);
    }
  }, [post?.id, fetchComments]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newComment.trim() === '' || !user) return;

    try {
      setSubmitting(true);
      const data = await boardsApi.createComment(post.id, newComment.trim());
      setComments([...comments, data]);
      setNewComment('');
    } catch (error) {
      console.error('Failed to post comment', error);
      alert('Failed to post comment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h3>Comments on "{post.title}"</h3>
          <button className={styles.closeButton} onClick={onClose}>×</button>
        </div>
        <div className={styles.commentList}>
          {loading ? (
            <p className={styles.noComments}>Loading comments...</p>
          ) : (
            <>
              {comments.map(comment => (
                <div key={comment.message_id} className={styles.comment}>
                  <span className={styles.commentAvatar}>👤</span>
                  <div className={styles.commentBody}>
                    <span className={styles.commentUser}>
                      {comment.author?.username || comment.author?.display_name || 'Unknown'}
                    </span>
                    <p className={styles.commentText}>{comment.content}</p>
                    <span className={styles.commentTime}>
                      {new Date(comment.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
              {comments.length === 0 && !loading && (
                <p className={styles.noComments}>No comments yet.</p>
              )}
            </>
          )}
        </div>
        {user ? (
          <form className={styles.commentForm} onSubmit={handleSubmit}>
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Write a comment..."
              disabled={submitting}
            />
            <button type="submit" disabled={submitting || !newComment.trim()}>
              {submitting ? 'Posting...' : 'Post'}
            </button>
          </form>
        ) : (
          <div className={styles.commentForm}>
            <p style={{ color: 'var(--text-secondary)', padding: '10px' }}>
              Please <a href="/login">login</a> to post comments.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}