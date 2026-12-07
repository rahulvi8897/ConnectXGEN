import axiosInstance from './axios'

export const contactsApi = {
  list: ({ q, favoritesOnly } = {}) =>
    axiosInstance.get('/contacts/', { params: { q, favorites: favoritesOnly ? 'true' : undefined } }),
  add: (contactUserId, nickname) =>
    axiosInstance.post('/contacts/', { contact_user_id: contactUserId, nickname }),
  remove: (contactId) => axiosInstance.delete(`/contacts/${contactId}/`),
  toggleFavorite: (contactId) => axiosInstance.post(`/contacts/${contactId}/favorite/`),
  listBlocked: () => axiosInstance.get('/contacts/blocked/'),
  block: (userId) => axiosInstance.post('/contacts/block/', { user_id: userId }),
  unblock: (userId) => axiosInstance.post(`/contacts/unblock/${userId}/`),
}
