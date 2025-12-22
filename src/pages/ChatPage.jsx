import React, { useState, useEffect, useRef, useMemo } from 'react';
import styles from './ChatPage.module.css';
import { useAuth } from '../app/context/AuthContext';
import useWebSocket from '../shared/hooks/useWebSocket';
import { chatApi } from '../features/chat/api';

export default function ChatPage() {
  const { user } = useAuth();
  const [activeChat, setActiveChat] = useState('global'); // 'global' или user_id для личных сообщений
  const [conversations, setConversations] = useState([]);
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [showUserList, setShowUserList] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const messagesEndRef = useRef(null);

  // Загружаем список бесед (периодически обновляем для получения новых бесед)
  useEffect(() => {
    if (user) {
      const loadConversations = async () => {
        try {
          const data = await chatApi.getConversations();
          setConversations(data);
        } catch (error) {
          console.error('Failed to load conversations', error);
        }
      };
      loadConversations();
      // Обновляем список бесед каждые 5 секунд
      const interval = setInterval(loadConversations, 5000);
      return () => clearInterval(interval);
    }
  }, [user]);

  // Загружаем список пользователей при поиске
  useEffect(() => {
    if (user && showUserList) {
      if (searchQuery.trim().length >= 1) {
        setLoadingUsers(true);
        const searchUsers = async () => {
          try {
            const data = await chatApi.searchUsers(searchQuery.trim());
            // Показываем всех найденных пользователей
            console.log('Search results:', data);
            setUsers(data);
          } catch (error) {
            console.error('Failed to search users', error);
            setUsers([]);
          } finally {
            setLoadingUsers(false);
          }
        };
        const timer = setTimeout(searchUsers, 300); // Debounce
        return () => clearTimeout(timer);
      } else {
        setUsers([]);
        setLoadingUsers(false);
      }
    } else {
      setUsers([]);
      setLoadingUsers(false);
      setSearchQuery('');
    }
  }, [user, showUserList, searchQuery, conversations]);

  // Загружаем сообщения при смене активного чата
  useEffect(() => {
    if (user) {
      if (activeChat === 'global') {
        // Для глобального чата загружаем историю из API
        const loadGlobalMessages = async () => {
          try {
            const data = await chatApi.getGlobalChatMessages();
            setMessages(data.map(msg => ({
              user: msg.sender_username,
              text: msg.content,
              sent_at: msg.created_at,
            })));
          } catch (error) {
            console.error('Failed to load global messages', error);
            setMessages([]);
          }
        };
        loadGlobalMessages();
      } else {
        // Для личных сообщений загружаем из API
        const loadMessages = async () => {
          try {
            const data = await chatApi.getConversation(parseInt(activeChat));
            // Преобразуем данные в нужный формат с именами пользователей
            setMessages(data.map(msg => ({
              message_id: msg.message_id,
              sender_id: msg.sender_id,
              recipient_id: msg.recipient_id,
              sender_username: msg.sender_username,
              recipient_username: msg.recipient_username,
              content: msg.content,
              is_read: msg.is_read,
              created_at: msg.created_at,
            })));
            // Помечаем сообщения как прочитанные
            await chatApi.markConversationRead(parseInt(activeChat));
            // Обновляем список бесед чтобы убрать счетчик непрочитанных
            const updatedConversations = await chatApi.getConversations();
            setConversations(updatedConversations);
          } catch (error) {
            console.error('Failed to load messages', error);
            setMessages([]);
          }
        };
        loadMessages();
      }
    }
  }, [activeChat, user]);


  const handleMessage = (msg) => {
    if (msg.type === 'chat_message') {
      // Глобальное сообщение
      if (msg.payload && activeChat === 'global') {
        setMessages((prev) => {
          // Проверяем дубликаты по содержимому и времени
          const duplicate = prev.find(m => 
            m.user === msg.payload.user &&
            m.text === msg.payload.text &&
            Math.abs(new Date(m.sent_at).getTime() - new Date(msg.payload.sent_at).getTime()) < 2000
          );
          if (duplicate) {
            console.log('Global message already exists (duplicate)');
            return prev;
          }
          return [...prev, {
            user: msg.payload.user,
            text: msg.payload.text,
            sent_at: msg.payload.sent_at,
          }];
        });
      }
    } else if (msg.type === 'direct_message') {
      // Личное сообщение
      if (msg.payload && msg.payload.sender_id && msg.payload.recipient_id) {
        console.log('Received direct message:', {
          sender_id: msg.payload.sender_id,
          recipient_id: msg.payload.recipient_id,
          sender_username: msg.payload.sender_username,
          current_user_id: user.user_id,
          activeChat: activeChat
        });
        
        // Определяем ID другого пользователя в беседе
        // otherUserId - это тот, с кем ведется беседа (не текущий пользователь)
        const otherUserId = msg.payload.sender_id === user.user_id 
          ? msg.payload.recipient_id 
          : msg.payload.sender_id;
        
        console.log('Calculated otherUserId:', otherUserId, 'activeChat:', activeChat);
        
        // Проверяем, что сообщение относится к текущему активному чату
        const isForCurrentChat = activeChat !== 'global' && parseInt(activeChat) === otherUserId;
        
        console.log('Is for current chat:', isForCurrentChat);
        
        if (isForCurrentChat) {
          // Проверяем, нет ли уже такого сообщения (по message_id или по содержимому и времени)
          setMessages((prev) => {
            // Проверяем дубликаты по message_id
            if (msg.payload.message_id) {
              const exists = prev.some(m => m.message_id === msg.payload.message_id);
              if (exists) {
                console.log('Message already exists (by message_id)');
                return prev;
              }
            }
            // Или проверяем по содержимому и времени (если нет message_id)
            const duplicate = prev.find(m => 
              m.sender_id === msg.payload.sender_id &&
              m.recipient_id === msg.payload.recipient_id &&
              m.content === (msg.payload.content || msg.payload.text) &&
              Math.abs(new Date(m.created_at || m.sent_at).getTime() - new Date(msg.payload.created_at || msg.payload.sent_at).getTime()) < 2000
            );
            if (duplicate) {
              console.log('Message already exists (by content/time)');
              return prev;
            }
            
            console.log('Adding new message to chat');
            return [...prev, {
              message_id: msg.payload.message_id,
              sender_id: msg.payload.sender_id,
              recipient_id: msg.payload.recipient_id,
              sender_username: msg.payload.sender_username,
              recipient_username: msg.payload.recipient_username,
              content: msg.payload.content || msg.payload.text,
              is_read: msg.payload.is_read,
              created_at: msg.payload.created_at || msg.payload.sent_at,
            }];
          });
        }
        
        // Обновляем список бесед при получении нового сообщения (даже если не для текущего чата)
        chatApi.getConversations().then(data => {
          setConversations(data);
        }).catch(err => console.error('Failed to reload conversations', err));
      }
    }
  };

  // Формируем WebSocket URL на основе активного чата
  const wsUrl = useMemo(() => {
    if (!user) return null;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    let host = import.meta.env.VITE_API_URL?.replace(/^https?:\/\//, '') || 'localhost:8000';
    host = host.replace(/\/api\/?$/, '');
    
    if (activeChat === 'global') {
      return `${protocol}//${host}/api/realtime/chat?chat_type=global`;
    } else {
      // Для личных сообщений передаем оба ID
      return `${protocol}//${host}/api/realtime/chat?chat_type=direct&user_id=${activeChat}&current_user_id=${user.user_id}`;
    }
  }, [activeChat, user]);

  const { send, ready, disconnect } = useWebSocket({
    url: wsUrl,
    onMessage: handleMessage,
    onOpen: () => {
      console.log('WebSocket connected for chat:', activeChat);
    },
    onClose: () => {
      console.log('WebSocket disconnected for chat:', activeChat);
    },
    reconnect: true,
  });

  // Логируем URL для отладки
  useEffect(() => {
    if (wsUrl) {
      console.log('WebSocket URL:', wsUrl);
    }
  }, [wsUrl]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || !user || !ready) return;

    const messageText = inputMessage.trim();
    setInputMessage('');

    try {
      if (activeChat === 'global') {
        // Глобальный чат через WebSocket с sender_id для сохранения
        // НЕ добавляем сообщение локально - оно придет через WebSocket
        try {
          await send({
            session_id: 'chat-global',
            sender_id: user.user_id,  // Добавляем sender_id для сохранения в БД
            message: {
              user: user.username || user.display_name || 'Anonymous',
              text: messageText,
            },
          });
        } catch (err) {
          // Игнорируем ошибки ack-timeout для глобального чата (сообщение все равно отправлено)
          if (err.message !== 'ack-timeout') {
            console.error('Failed to send global message:', err);
            // Восстанавливаем сообщение в поле ввода при ошибке
            setInputMessage(messageText);
          }
        }
      } else {
        // Личное сообщение через API (оно автоматически отправится через WebSocket)
        // НЕ добавляем сообщение локально - оно придет через WebSocket
        await chatApi.sendMessage(parseInt(activeChat), messageText);
        
        // Обновляем список бесед
        chatApi.getConversations().then(data => {
          setConversations(data);
        }).catch(err => console.error('Failed to reload conversations', err));
      }
    } catch (error) {
      console.error('Failed to send message', error);
      setInputMessage(messageText);
    }
  };

  const startConversation = async (userId) => {
    // Проверяем, что не пытаемся создать чат с самим собой
    if (userId === user.user_id) {
      console.warn('Cannot start conversation with yourself');
      return;
    }
    setActiveChat(userId.toString());
    setShowUserList(false);
    setSearchQuery('');
    // Загружаем сообщения для нового чата
    try {
      const data = await chatApi.getConversation(userId);
      // Преобразуем данные в нужный формат
      setMessages(data.map(msg => ({
        message_id: msg.message_id,
        sender_id: msg.sender_id,
        recipient_id: msg.recipient_id,
        sender_username: msg.sender_username,
        recipient_username: msg.recipient_username,
        content: msg.content,
        is_read: msg.is_read,
        created_at: msg.created_at,
      })));
    } catch (error) {
      console.error('Failed to load conversation', error);
      setMessages([]);
    }
  };

  const getChatTitle = () => {
    if (activeChat === 'global') {
      return 'Global Chat';
    }
    const conversation = conversations.find(c => c.other_user_id === parseInt(activeChat));
    return conversation ? conversation.other_username : 'Chat';
  };

  if (!user) {
    return (
      <div className={styles.container}>
        <div className={styles.loginPrompt}>
          <p>Please <a href="/login">login</a> to use the chat.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.chatWrapper}>
        {/* Боковая панель с чатами */}
        <div className={styles.sidebar}>
          <div className={styles.sidebarHeader}>
            <h2>Chats</h2>
            <button
              className={styles.newChatButton}
              onClick={() => setShowUserList(!showUserList)}
              title="New chat"
            >
              +
            </button>
          </div>
          
          {showUserList && (
            <div className={styles.userList}>
              <div className={styles.userListHeader}>Search user by username:</div>
              <input
                type="text"
                className={styles.searchInput}
                placeholder="Type username..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
              />
              {loadingUsers ? (
                <div className={styles.userItem} style={{ color: 'var(--text-secondary)', cursor: 'default' }}>
                  Searching...
                </div>
              ) : searchQuery.trim().length < 1 ? (
                <div className={styles.userItem} style={{ color: 'var(--text-secondary)', cursor: 'default' }}>
                  Type at least 1 character to search
                </div>
              ) : users.length === 0 ? (
                <div className={styles.userItem} style={{ color: 'var(--text-secondary)', cursor: 'default' }}>
                  No users found
                </div>
              ) : (
                users.map(u => (
                  <div
                    key={u.user_id}
                    className={styles.userItem}
                    onClick={() => startConversation(u.user_id)}
                  >
                    {u.username || u.display_name || `User ${u.user_id}`}
                  </div>
                ))
              )}
            </div>
          )}

          <div className={styles.chatList}>
            <div
              className={`${styles.chatItem} ${activeChat === 'global' ? styles.active : ''}`}
              onClick={() => setActiveChat('global')}
            >
              <div className={styles.chatItemName}>Global Chat</div>
            </div>
            {conversations.map(conv => (
              <div
                key={conv.other_user_id}
                className={`${styles.chatItem} ${activeChat === conv.other_user_id.toString() ? styles.active : ''}`}
                onClick={() => setActiveChat(conv.other_user_id.toString())}
              >
                <div className={styles.chatItemName}>{conv.other_username}</div>
                {conv.unread_count > 0 && (
                  <div className={styles.unreadBadge}>{conv.unread_count}</div>
                )}
                {conv.last_message && (
                  <div className={styles.chatItemPreview}>
                    {conv.last_message.content.substring(0, 30)}...
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Основная область чата */}
        <div className={styles.chatArea}>
          <div className={styles.chatHeader}>
            <h2>{getChatTitle()}</h2>
            <div className={styles.status}>
              <span className={ready ? styles.connected : styles.disconnected}>
                {ready ? '● Connected' : '○ Disconnected'}
              </span>
            </div>
          </div>
          
          <div className={styles.messagesContainer}>
            {messages.length === 0 ? (
              <div className={styles.emptyState}>
                <p>No messages yet. Start the conversation!</p>
              </div>
            ) : (
              messages.map((msg, index) => {
                const isOwn = activeChat !== 'global' && msg.sender_id === user.user_id;
                // Определяем имя отправителя
                let senderName = 'Unknown';
                if (activeChat === 'global') {
                  senderName = msg.user || 'Unknown';
                } else {
                  if (isOwn) {
                    senderName = 'You';
                  } else {
                    // Используем sender_username из сообщения или ищем в беседах
                    senderName = msg.sender_username || 
                      conversations.find(c => c.other_user_id === msg.sender_id)?.other_username ||
                      getChatTitle();
                  }
                }
                
                return (
                  <div
                    key={msg.message_id || index}
                    className={`${styles.message} ${isOwn ? styles.ownMessage : ''}`}
                  >
                    <div className={styles.messageHeader}>
                      <span className={styles.messageUser}>
                        {senderName}
                      </span>
                      <span className={styles.messageTime}>
                        {msg.sent_at || msg.created_at
                          ? new Date(msg.sent_at || msg.created_at).toLocaleTimeString()
                          : new Date().toLocaleTimeString()}
                      </span>
                    </div>
                    <div className={styles.messageText}>
                      {activeChat === 'global' ? msg.text : msg.content}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          <form className={styles.inputForm} onSubmit={handleSubmit}>
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder={ready ? 'Type a message...' : 'Connecting...'}
              disabled={!ready}
              className={styles.messageInput}
            />
            <button
              type="submit"
              disabled={!ready || !inputMessage.trim()}
              className={styles.sendButton}
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
