import axiosInstance from './axios'

export const notificationsApi = {
  list: () => axiosInstance.get('/notifications/'),
  unreadCount: () => axiosInstance.get('/notifications/unread-count/'),
  markRead: (notificationId) => axiosInstance.post(`/notifications/${notificationId}/read/`),
  markAllRead: () => axiosInstance.post('/notifications/read-all/'),
}
