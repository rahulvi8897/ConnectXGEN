import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  activeSidebarView: 'chats', // chats | contacts | notifications | settings
  isConnected: false,
}

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setSidebarView(state, action) {
      state.activeSidebarView = action.payload
    },
    setSocketConnected(state, action) {
      state.isConnected = action.payload
    },
  },
})

export const { setSidebarView, setSocketConnected } = uiSlice.actions
export default uiSlice.reducer
