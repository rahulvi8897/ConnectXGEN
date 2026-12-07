import axiosInstance from './axios'

export const messagesApi = {
  list: (conversationId, cursor) =>
    axiosInstance.get(`/chat/conversations/${conversationId}/messages/`, { params: cursor ? { cursor } : {} }),

  send: (conversationId, { content, messageType = 'text', file, replyToId, isViewOnce }) => {
    const formData = new FormData()
    if (content) formData.append('content', content)
    formData.append('message_type', messageType)
    if (file) formData.append('file', file)
    if (replyToId) formData.append('reply_to_id', replyToId)
    if (isViewOnce) formData.append('is_view_once', 'true')
    return axiosInstance.post(`/chat/conversations/${conversationId}/messages/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  edit: (messageId, content) => axiosInstance.patch(`/chat/messages/${messageId}/`, { content }),
  deleteForEveryone: (messageId) => axiosInstance.post(`/chat/messages/${messageId}/delete-for-everyone/`),
  deleteForMe: (messageId) => axiosInstance.post(`/chat/messages/${messageId}/delete-for-me/`),
  react: (messageId, emoji) => axiosInstance.post(`/chat/messages/${messageId}/react/`, { emoji }),
  pin: (messageId) => axiosInstance.post(`/chat/messages/${messageId}/pin/`),
  star: (messageId) => axiosInstance.post(`/chat/messages/${messageId}/star/`),
  forward: (messageId, conversationIds) =>
    axiosInstance.post(`/chat/messages/${messageId}/forward/`, { conversation_ids: conversationIds }),
  markRead: (conversationId, upToMessageId) =>
    axiosInstance.post(`/chat/conversations/${conversationId}/messages/read/`, { up_to_message_id: upToMessageId }),
  markDelivered: (messageIds) => axiosInstance.post('/chat/messages/delivered/', { message_ids: messageIds }),
  search: (conversationId, query) =>
    axiosInstance.get(`/chat/conversations/${conversationId}/messages/search/`, { params: { q: query } }),
  starred: () => axiosInstance.get('/chat/messages/starred/'),
  globalSearch: (query) => axiosInstance.get('/chat/messages/search/', { params: { q: query } }),
  markViewed: (messageId) => axiosInstance.post(`/chat/messages/${messageId}/viewed/`),
}
