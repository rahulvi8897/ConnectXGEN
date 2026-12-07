import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { groupsApi } from '../../api/groups'

const initialState = {
  groups: [],
  activeGroup: null,
  status: 'idle',
}

export const fetchGroups = createAsyncThunk('groups/fetchAll', async () => {
  const { data } = await groupsApi.list()
  return data.results ?? data
})

export const createGroup = createAsyncThunk('groups/create', async (payload) => {
  const { data } = await groupsApi.create(payload)
  return data
})

export const fetchGroupDetail = createAsyncThunk('groups/fetchDetail', async (groupId) => {
  const { data } = await groupsApi.getDetail(groupId)
  return data
})

export const updateGroup = createAsyncThunk('groups/update', async ({ groupId, payload }) => {
  const { data } = await groupsApi.update(groupId, payload)
  return data
})

export const addGroupMembers = createAsyncThunk('groups/addMembers', async ({ groupId, memberIds }) => {
  const { data } = await groupsApi.addMembers(groupId, memberIds)
  return data
})

export const removeGroupMember = createAsyncThunk('groups/removeMember', async ({ groupId, userId }) => {
  await groupsApi.removeMember(groupId, userId)
  return { groupId, userId }
})

export const leaveGroup = createAsyncThunk('groups/leave', async (groupId) => {
  await groupsApi.leave(groupId)
  return groupId
})

const groupsSlice = createSlice({
  name: 'groups',
  initialState,
  reducers: {
    clearActiveGroup(state) {
      state.activeGroup = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchGroups.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchGroups.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.groups = action.payload
      })
      .addCase(createGroup.fulfilled, (state, action) => {
        state.groups.unshift(action.payload)
      })
      .addCase(fetchGroupDetail.fulfilled, (state, action) => {
        state.activeGroup = action.payload
      })
      .addCase(updateGroup.fulfilled, (state, action) => {
        state.activeGroup = action.payload
        const idx = state.groups.findIndex((g) => g.id === action.payload.id)
        if (idx !== -1) state.groups[idx] = { ...state.groups[idx], ...action.payload }
      })
      .addCase(addGroupMembers.fulfilled, (state, action) => {
        state.activeGroup = action.payload
      })
      .addCase(removeGroupMember.fulfilled, (state, action) => {
        if (state.activeGroup) {
          state.activeGroup.members = state.activeGroup.members.filter(
            (m) => m.user.id !== action.payload.userId
          )
        }
      })
      .addCase(leaveGroup.fulfilled, (state, action) => {
        state.groups = state.groups.filter((g) => g.id !== action.payload)
      })
  },
})

export const { clearActiveGroup } = groupsSlice.actions
export default groupsSlice.reducer
