import axiosInstance from './axios'

export const adminApi = {
  overview: () => axiosInstance.get('/admin/overview/'),
  users: (params) => axiosInstance.get('/admin/users/', { params }),
  updateUser: (userId, payload) => axiosInstance.patch(`/admin/users/${userId}/`, payload),
  loginActivity: (params) => axiosInstance.get('/admin/login-activity/', { params }),
  auditLogs: (params) => axiosInstance.get('/admin/audit-logs/', { params }),
  projectReport: () => axiosInstance.get('/admin/reports/project.pdf', { responseType: 'blob' }),
}
