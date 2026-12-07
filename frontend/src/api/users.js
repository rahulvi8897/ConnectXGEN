import axiosInstance from './axios'

export const usersApi = {
  getProfile: () => axiosInstance.get('/users/me/'),
  updateProfile: (payload) => axiosInstance.patch('/users/me/', payload),
  uploadAvatar: (file) => {
    const formData = new FormData()
    formData.append('avatar', file)
    return axiosInstance.post('/users/me/avatar/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  changePassword: (payload) => axiosInstance.post('/users/me/change-password/', payload),
  loginActivity: () => axiosInstance.get('/users/me/login-activity/'),
  search: (query) => axiosInstance.get('/users/search/', { params: { q: query } }),
}
