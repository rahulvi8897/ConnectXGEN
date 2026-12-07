import { configureStore } from '@reduxjs/toolkit'
import authReducer, { sessionExpired } from './slices/authSlice'
import chatReducer from './slices/chatSlice'
import groupsReducer from './slices/groupsSlice'
import contactsReducer from './slices/contactsSlice'
import notificationsReducer from './slices/notificationsSlice'
import statusReducer from './slices/statusSlice'
import callReducer from './slices/callSlice'
import groupCallReducer from './slices/groupCallSlice'
import callLogReducer from './slices/callLogSlice'
import uiReducer from './slices/uiSlice'
import { setSessionExpiredHandler } from '../api/axios'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    chat: chatReducer,
    groups: groupsReducer,
    contacts: contactsReducer,
    notifications: notificationsReducer,
    status: statusReducer,
    call: callReducer,
    groupCall: groupCallReducer,
    callLog: callLogReducer,
    ui: uiReducer,
  },
})

setSessionExpiredHandler(() => store.dispatch(sessionExpired()))

export default store
