import axiosInstance from './axios'

export const callsApi = {
  list: (filter) => axiosInstance.get('/calls/', { params: filter ? { filter } : undefined }),
}
