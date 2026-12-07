import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { contactsApi } from '../../api/contacts'

const initialState = {
  contacts: [],
  blocked: [],
  status: 'idle',
}

export const fetchContacts = createAsyncThunk('contacts/fetchAll', async (params) => {
  const { data } = await contactsApi.list(params)
  return data.results
})

export const addContact = createAsyncThunk('contacts/add', async ({ contactUserId, nickname }) => {
  const { data } = await contactsApi.add(contactUserId, nickname)
  return data
})

export const toggleFavoriteContact = createAsyncThunk('contacts/toggleFavorite', async (contactId) => {
  const { data } = await contactsApi.toggleFavorite(contactId)
  return data
})

export const removeContact = createAsyncThunk('contacts/remove', async (contactId) => {
  await contactsApi.remove(contactId)
  return contactId
})

export const fetchBlockedUsers = createAsyncThunk('contacts/fetchBlocked', async () => {
  const { data } = await contactsApi.listBlocked()
  return data.results ?? data
})

export const blockUser = createAsyncThunk('contacts/block', async (userId) => {
  const { data } = await contactsApi.block(userId)
  return data
})

export const unblockUser = createAsyncThunk('contacts/unblock', async (userId) => {
  await contactsApi.unblock(userId)
  return userId
})

const contactsSlice = createSlice({
  name: 'contacts',
  initialState,
  extraReducers: (builder) => {
    builder
      .addCase(fetchContacts.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchContacts.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.contacts = action.payload
      })
      .addCase(addContact.fulfilled, (state, action) => {
        state.contacts.unshift(action.payload)
      })
      .addCase(toggleFavoriteContact.fulfilled, (state, action) => {
        const idx = state.contacts.findIndex((c) => c.id === action.payload.id)
        if (idx !== -1) state.contacts[idx] = action.payload
      })
      .addCase(removeContact.fulfilled, (state, action) => {
        state.contacts = state.contacts.filter((c) => c.id !== action.payload)
      })
      .addCase(fetchBlockedUsers.fulfilled, (state, action) => {
        state.blocked = action.payload
      })
      .addCase(blockUser.fulfilled, (state, action) => {
        state.blocked.unshift(action.payload)
      })
      .addCase(unblockUser.fulfilled, (state, action) => {
        state.blocked = state.blocked.filter((b) => b.blocked_user.id !== action.payload)
      })
  },
})

export default contactsSlice.reducer
