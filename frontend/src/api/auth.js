import axiosInstance from './axios'

export const authApi = {
  register: (payload) => axiosInstance.post('/auth/register/', payload),
  login: (payload) => axiosInstance.post('/auth/login/', payload),
  refresh: (refresh) => axiosInstance.post('/auth/refresh/', { refresh }),
  logout: (refresh) => axiosInstance.post('/auth/logout/', { refresh }),
}
