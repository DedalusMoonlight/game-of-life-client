import api from '../../../lib/axios';

export const boardsApi = {
  getBoards: async (params) => {
    const { data } = await api.get('/v1/boards', { params });
    return data;
  },

  createBoard: async (boardData) => {
    const { data } = await api.post('/v1/boards', boardData);
    return data;
  },

  getState: async (boardId) => {
    const { data } = await api.get(`/v1/boards/${boardId}/state`);
    return data;
  },

  patchCells: async (boardId, payload) => {
    const { data } = await api.patch(`/v1/boards/${boardId}/cells`, payload);
    return data;
  },

  step: async (boardId) => {
    const { data } = await api.post(`/v1/boards/${boardId}/step`);
    return data;
  },

  reset: async (boardId) => {
    const { data } = await api.post(`/v1/boards/${boardId}/reset`);
    return data;
  },
  
  getPatterns: async (sortBy = 'likes', skip = 0, limit = 50) => {
    // В patterns.py теперь возвращаются likes_count и is_liked
    const { data } = await api.get('/patterns', { 
      params: { sort_by: sortBy, skip, limit }
    }); 
    return data;
  },
  
  getComments: async (patternId) => {
    const { data } = await api.get(`/patterns/${patternId}/comments`);
    return data;
  },
  
  createComment: async (patternId, content) => {
    const { data } = await api.post(`/patterns/${patternId}/comments`, { content });
    return data;
  },
  
  createPattern: async (payload) => {
    const { data } = await api.post('/patterns', payload);
    return data;
  },

  toggleLike: async (patternId) => {
    const { data } = await api.post(`/patterns/${patternId}/like`);
    return data;
  },

  getMyPatterns: async (includePublic = true) => {
    const { data } = await api.get('/patterns/my', { params: { include_public: includePublic } });
    return data;
  },

  publishPattern: async (patternId) => {
    const { data } = await api.patch(`/patterns/${patternId}/publish`);
    return data;
  },

  deletePattern: async (patternId) => {
    await api.delete(`/patterns/${patternId}`);
  },

  updateBoard: async (boardId, boardData) => {
    const { data } = await api.put(`/v1/boards/${boardId}`, boardData);
    return data;
  }
};