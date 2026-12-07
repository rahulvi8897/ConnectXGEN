import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { notificationsApi } from '../../api/notifications'

const initialState = {
  items: [],
  unreadCount: 0,
  status: 'idle',
}

export const fetchNotifications = createAsyncThunk('notifications/fetchAll', async () => {
  const { data } = await notificationsApi.list()
  return data.results
})

export const fetchUnreadCount = createAsyncThunk('notifications/fetchUnreadCount', async () => {
  const { data } = await notificationsApi.unreadCount()
  return data.unread_count
})

export const markNotificationRead = createAsyncThunk('notifications/markRead', async (notificationId) => {
  await notificationsApi.markRead(notificationId)
  return notificationId
})

export const markAllNotificationsRead = createAsyncThunk('notifications/markAllRead', async () => {
  await notificationsApi.markAllRead()
})

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    notificationReceived(state, action) {
      state.items.unshift(action.payload)
      state.unreadCount += 1
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.items = action.payload
        state.status = 'succeeded'
      })
      .addCase(fetchUnreadCount.fulfilled, (state, action) => {
        state.unreadCount = action.payload
      })
      .addCase(markNotificationRead.fulfilled, (state, action) => {
        const item = state.items.find((n) => n.id === action.payload)
        if (item && !item.is_read) {
          item.is_read = true
          state.unreadCount = Math.max(0, state.unreadCount - 1)
        }
      })
      .addCase(markAllNotificationsRead.fulfilled, (state) => {
        state.items.forEach((n) => (n.is_read = true))
        state.unreadCount = 0
      })
  },
})

export const { notificationReceived } = notificationsSlice.actions
export default notificationsSlice.reducer
