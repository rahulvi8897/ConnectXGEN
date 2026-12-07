import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { statusApi } from '../../api/status'

const initialState = {
  items: [],
  status: 'idle',
}

export const fetchStatusFeed = createAsyncThunk('status/fetchFeed', async () => {
  const { data } = await statusApi.list()
  return data.results ?? data
})

export const postTextStatus = createAsyncThunk('status/postText', async ({ text, backgroundColor }) => {
  const { data } = await statusApi.createText(text, backgroundColor)
  return data
})

export const postImageStatus = createAsyncThunk('status/postImage', async ({ file, caption }) => {
  const { data } = await statusApi.createImage(file, caption)
  return data
})

export const deleteStatus = createAsyncThunk('status/delete', async (statusId) => {
  await statusApi.remove(statusId)
  return statusId
})

export const markStatusViewed = createAsyncThunk('status/markViewed', async (statusId) => {
  const { data } = await statusApi.markViewed(statusId)
  return data
})

const statusSlice = createSlice({
  name: 'status',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchStatusFeed.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchStatusFeed.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload
      })
      .addCase(postTextStatus.fulfilled, (state, action) => {
        state.items.unshift(action.payload)
      })
      .addCase(postImageStatus.fulfilled, (state, action) => {
        state.items.unshift(action.payload)
      })
      .addCase(deleteStatus.fulfilled, (state, action) => {
        state.items = state.items.filter((s) => s.id !== action.payload)
      })
      .addCase(markStatusViewed.fulfilled, (state, action) => {
        const item = state.items.find((s) => s.id === action.payload.id)
        if (item) {
          item.viewed_by_me = true
          item.view_count = action.payload.view_count
        }
      })
  },
})

export default statusSlice.reducer
