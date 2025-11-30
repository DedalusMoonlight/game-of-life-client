import React, { useState, useMemo } from 'react';
import styles from './ChatPage.module.css';
import { SendIcon, UserIcon, CommunityIcon } from '../icons';
import { mockChats, mockChatMessages } from '../mockData';

export default function ChatPage() {
  const [activeChatId, setActiveChatId] = useState(mockChats[0].id);

  const activeMessages = useMemo(() => {
    return mockChatMessages.filter(msg => msg.chatId === activeChatId);
  }, [activeChatId]);

  const renderAvatar = (chat) => {
    if (chat.type === 'group') {
      return <CommunityIcon className={styles.icon} />;
    }
    if (chat.avatar && chat.avatar.length < 5) {
      return chat.avatar;
    }
    return <UserIcon className={styles.icon} />;
  };

  return (
    <div className={styles.container}>
      <aside className={styles.chatList}>
        {mockChats.map(chat => (
          <div 
            key={chat.id} 
            className={`${styles.chatItem} ${chat.id === activeChatId ? styles.active : ''}`}
            onClick={() => setActiveChatId(chat.id)}
          >
            <span className={styles.avatar}>
              {renderAvatar(chat)}
            </span>
            <span className={styles.name}>{chat.name}</span>
          </div>
        ))}
      </aside>
      <section className={styles.chatWindow}>
        <div className={styles.messages}>
            {activeMessages.length > 0 ? (
                activeMessages.map(msg => (
                    <div key={msg.id} className={`${styles.message} ${msg.user === 'You' ? styles.ownMessage : ''}`}>
                        <div className={styles.messageUser}>{msg.user}</div>
                        <div className={styles.messageText}>{msg.text}</div>
                    </div>
                ))
            ) : (
                <div className={styles.emptyState}>No messages in this chat yet.</div>
            )}
        </div>
        <div className={styles.chatInputArea}>
          <input type="text" placeholder="Type a message..." className={styles.chatInput} />
          <button className={styles.sendButton}>
             <SendIcon className={styles.sendIcon} />
          </button>
        </div>
      </section>
    </div>
  );
}