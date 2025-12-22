import React, { useState, useEffect, useCallback } from 'react';
import styles from './CommunityPage.module.css';
import PostCard from '../features/boards/components/PostCard';
import CommentModal from '../features/boards/components/CommentModal';
import { boardsApi } from '../features/boards/api';
import useWebSocket from '../shared/hooks/useWebSocket';
import { useAuth } from '../app/context/AuthContext';

export default function CommunityPage() {
  const [modalPost, setModalPost] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('likes'); // 'likes', 'newest', 'oldest'
  const { user } = useAuth();

  const fetchPatterns = useCallback(async () => {
    try {
      setLoading(true);
      const data = await boardsApi.getPatterns(sortBy);
      const mappedPosts = data.map(pattern => ({
          id: pattern.pattern_id,
          author: { 
              name: pattern.author?.username || 'Unknown', 
              avatar: pattern.author?.avatar_url || '👤' 
          },
          title: pattern.name,
          description: pattern.description,
          likes: pattern.likes_count || 0,
          is_liked: pattern.is_liked || false,
          patternData: pattern.configuration_data?.alive_cells || [],
          patternWidth: pattern.configuration_data?.width,
          patternHeight: pattern.configuration_data?.height,
          comments: [],
          commentsCount: pattern.comments_count || 0, // Используем счетчик из API
          created_at: pattern.created_at
      }));
      setPosts(mappedPosts);
    } catch (error) {
      console.error("Failed to fetch patterns", error);
    } finally {
      setLoading(false);
    }
  }, [sortBy]);

  useEffect(() => {
    fetchPatterns();
  }, [fetchPatterns]);

  // WebSocket для синхронизации лайков и комментариев
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = import.meta.env.VITE_API_URL?.replace(/^https?:\/\//, '') || 'localhost:8000';
  const wsHost = host.replace(/\/api\/?$/, '');
  const wsUrl = `${protocol}//${wsHost}/api/realtime/chat?chat_type=global`;

  const handleWebSocketMessage = useCallback((msg) => {
    if (msg.type === 'pattern_like_update' && msg.payload) {
      // Обновляем лайки для конкретного паттерна
      setPosts((prev) =>
        prev.map((post) =>
          post.id === msg.payload.pattern_id
            ? {
                ...post,
                likes: msg.payload.likes_count,
                is_liked: msg.payload.user_id === user?.user_id ? msg.payload.is_liked : post.is_liked,
              }
            : post
        )
      );
    } else if (msg.type === 'pattern_comment_new' && msg.payload) {
      // Обновляем счетчик комментариев из payload или увеличиваем на 1
      setPosts((prev) =>
        prev.map((post) =>
          post.id === msg.payload.pattern_id
            ? {
                ...post,
                commentsCount: msg.payload.comments_count !== undefined 
                  ? msg.payload.comments_count 
                  : (post.commentsCount || 0) + 1,
              }
            : post
        )
      );
    }
  }, [user?.user_id]);

  useWebSocket({
    url: wsUrl,
    onMessage: handleWebSocketMessage,
    reconnect: true,
  });

  // Обновляем список каждые 30 секунд для синхронизации (реже, так как есть WebSocket)
  useEffect(() => {
    const interval = setInterval(fetchPatterns, 30000);
    return () => clearInterval(interval);
  }, [fetchPatterns]);

  const handleOpenComments = (post) => {
    setModalPost(post);
  };

  const handleCloseModal = () => {
    setModalPost(null);
    // Обновляем список паттернов после закрытия модального окна для обновления счетчика комментариев
    fetchPatterns();
  };

  if (loading) return <div className={styles.container}>Loading community...</div>;

  return (
    <>
      <div className={styles.container}>
        <div className={styles.header}>
          <h2 className={styles.feedTitle}>Community Feed</h2>
          <div className={styles.sortControls}>
            <label>Sort by:</label>
            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value)}
              className={styles.sortSelect}
            >
              <option value="likes">Most Liked</option>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
            </select>
          </div>
        </div>
        {loading ? (
          <div className={styles.loading}>Loading patterns...</div>
        ) : posts.length === 0 ? (
          <div className={styles.emptyState}>
            <p>No patterns yet. Be the first to share your creation!</p>
          </div>
        ) : (
          <div className={styles.postsGrid}>
            {posts.map(post => (
              <PostCard key={post.id} post={post} onOpenComments={handleOpenComments} />
            ))}
          </div>
        )}
      </div>
      {modalPost && <CommentModal post={modalPost} onClose={handleCloseModal} />}
    </>
  );
}