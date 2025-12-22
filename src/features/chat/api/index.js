import api from '../../../lib/axios';

export const chatApi = {
  // Получить список всех бесед
  getConversations: async () => {
    const { data } = await api.get('/messages/conversations');
    return data;
  },

  // Получить сообщения в беседе с пользователем
  getConversation: async (otherUserId) => {
    const { data } = await api.get(`/messages/conversation/${otherUserId}`);
    return data; // Теперь возвращает DirectMessageWithUser с именами пользователей
  },

  // Отправить личное сообщение
  sendMessage: async (recipientId, content) => {
    const { data } = await api.post('/messages', {
      recipient_id: recipientId,
      content: content,
    });
    return data;
  },

  // Пометить беседу как прочитанную
  markConversationRead: async (otherUserId) => {
    await api.post(`/messages/conversation/${otherUserId}/read`);
  },

  // Получить список всех пользователей (для выбора собеседника)
  getUsers: async () => {
    const { data } = await api.get('/v1/users/');
    return data;
  },

  // Получить историю глобального чата
  getGlobalChatMessages: async () => {
    const { data } = await api.get('/messages/global');
    return data;
  },

  // Поиск пользователей по нику
  searchUsers: async (query) => {
    const { data } = await api.get('/messages/users/search', { params: { q: query } });
    return data;
  },

  // Отправить сообщение пользователю по нику
  sendMessageByUsername: async (username, content) => {
    const { data } = await api.post('/messages/send-by-username', {
      username,
      content,
    });
    return data;
  },
};

