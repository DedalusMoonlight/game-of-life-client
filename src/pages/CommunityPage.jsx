import React, { useState } from 'react';
import styles from './CommunityPage.module.css';
import PostCard from '../features/boards/components/PostCard';
import CommentModal from '../features/boards/components/CommentModal';
import { mockPosts } from '../mockData';

export default function CommunityPage() {
  const [modalPost, setModalPost] = useState(null);

  const handleOpenComments = (post) => {
    setModalPost(post);
  };

  const handleCloseModal = () => {
    setModalPost(null);
  };

  return (
    <>
      <div className={styles.container}>
        <h2 className={styles.feedTitle}>Community Feed</h2>
        <div className={styles.postsGrid}>
          {mockPosts.map(post => (
            <PostCard key={post.id} post={post} onOpenComments={handleOpenComments} />
          ))}
        </div>
      </div>
      {modalPost && <CommentModal post={modalPost} onClose={handleCloseModal} />}
    </>
  );
}