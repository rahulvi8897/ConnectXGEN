import axiosInstance from './axios'

export const chatApi = {
  listConversations: (archived = false) =>
    axiosInstance.get('/chat/conversations/', { params: archived ? { archived: 'true' } : {} }),
  startDirectConversation: (userId) => axiosInstance.post('/chat/conversations/direct/', { user_id: userId }),
  muteConversation: (conversationId, muted) =>
    axiosInstance.post(`/chat/conversations/${conversationId}/mute/`, { muted }),
  updatePreferences: (conversationId, payload) =>
    axiosInstance.post(`/chat/conversations/${conversationId}/preferences/`, payload),
  markUnread: (conversationId) =>
    axiosInstance.post(`/chat/conversations/${conversationId}/mark-unread/`),
  clearConversation: (conversationId) =>
    axiosInstance.post(`/chat/conversations/${conversationId}/clear/`),
  getPinnedMessages: (conversationId) => axiosInstance.get(`/chat/conversations/${conversationId}/pinned/`),
}
