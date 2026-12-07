import axiosInstance from './axios'

export const statusApi = {
  list: () => axiosInstance.get('/status/'),
  createText: (text, backgroundColor) =>
    axiosInstance.post('/status/', { status_type: 'text', text, background_color: backgroundColor }),
  createImage: (file, caption) => {
    const formData = new FormData()
    formData.append('status_type', 'image')
    formData.append('image', file)
    if (caption) formData.append('text', caption)
    return axiosInstance.post('/status/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  remove: (statusId) => axiosInstance.delete(`/status/${statusId}/`),
  markViewed: (statusId) => axiosInstance.post(`/status/${statusId}/view/`),
  viewers: (statusId) => axiosInstance.get(`/status/${statusId}/viewers/`),
}
