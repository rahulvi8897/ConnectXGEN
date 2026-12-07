import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { callsApi } from '../../api/calls'

const initialState = {
  items: [],
  status: 'idle',
}

export const fetchCallLogs = createAsyncThunk('callLog/fetchAll', async (filter) => {
  const { data } = await callsApi.list(filter)
  return data.results ?? data
})

const callLogSlice = createSlice({
  name: 'callLog',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCallLogs.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchCallLogs.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload
      })
  },
})

export default callLogSlice.reducer
