import axiosInstance from './axios'

export const groupsApi = {
  list: () => axiosInstance.get('/groups/'),
  create: ({ name, description, memberIds }) =>
    axiosInstance.post('/groups/', { name, description, member_ids: memberIds }),
  getDetail: (groupId) => axiosInstance.get(`/groups/${groupId}/`),
  update: (groupId, payload) => axiosInstance.patch(`/groups/${groupId}/`, payload),
  delete: (groupId) => axiosInstance.delete(`/groups/${groupId}/`),
  uploadAvatar: (groupId, file) => {
    const formData = new FormData()
    formData.append('avatar', file)
    return axiosInstance.post(`/groups/${groupId}/avatar/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  addMembers: (groupId, memberIds) => axiosInstance.post(`/groups/${groupId}/members/`, { member_ids: memberIds }),
  removeMember: (groupId, userId) => axiosInstance.post(`/groups/${groupId}/members/${userId}/remove/`),
  setAdmin: (groupId, userId, isAdmin) =>
    axiosInstance.post(`/groups/${groupId}/members/${userId}/admin/`, { is_admin: isAdmin }),
  leave: (groupId) => axiosInstance.post(`/groups/${groupId}/leave/`),
}
