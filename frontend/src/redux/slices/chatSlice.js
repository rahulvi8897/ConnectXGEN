import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { chatApi } from '../../api/chat'
import { messagesApi } from '../../api/messages'

const initialState = {
  conversations: [],
  conversationsStatus: 'idle',
  activeConversationId: null,
  messagesByConversation: {}, // { [conversationId]: { items: [], nextCursor, status } }
  typingByConversation: {}, // { [conversationId]: { [userId]: username } }
  onlineUsers: {}, // { [userId]: boolean }
}

export const fetchConversations = createAsyncThunk('chat/fetchConversations', async (archived = false) => {
  const { data } = await chatApi.listConversations(archived)
  return { archived, results: data.results }
})

export const updateConversationPreferences = createAsyncThunk(
  'chat/updatePreferences',
  async ({ conversationId, payload }) => {
    const { data } = await chatApi.updatePreferences(conversationId, payload)
    return data
  }
)

export const startDirectConversation = createAsyncThunk('chat/startDirect', async (userId) => {
  const { data } = await chatApi.startDirectConversation(userId)
  return data
})

export const fetchMessages = createAsyncThunk(
  'chat/fetchMessages',
  async ({ conversationId, cursor }) => {
    const { data } = await messagesApi.list(conversationId, cursor)
    return { conversationId, cursor, ...data }
  }
)

export const sendMessage = createAsyncThunk(
  'chat/sendMessage',
  async ({ conversationId, content, messageType, file, replyToId, isViewOnce }) => {
    const { data } = await messagesApi.send(conversationId, { content, messageType, file, replyToId, isViewOnce })
    return data
  }
)

export const editMessage = createAsyncThunk('chat/editMessage', async ({ messageId, content }) => {
  const { data } = await messagesApi.edit(messageId, content)
  return data
})

export const deleteMessageForEveryone = createAsyncThunk(
  'chat/deleteForEveryone',
  async (messageId) => {
    const { data } = await messagesApi.deleteForEveryone(messageId)
    return data
  }
)

export const deleteMessageForMe = createAsyncThunk('chat/deleteForMe', async ({ messageId, conversationId }) => {
  await messagesApi.deleteForMe(messageId)
  return { messageId, conversationId }
})

export const reactToMessage = createAsyncThunk('chat/react', async ({ messageId, emoji }) => {
  const { data } = await messagesApi.react(messageId, emoji)
  return data
})

export const markConversationRead = createAsyncThunk(
  'chat/markRead',
  async ({ conversationId, upToMessageId }) => {
    await messagesApi.markRead(conversationId, upToMessageId)
    return { conversationId }
  }
)

function upsertConversation(state, conversation) {
  const idx = state.conversations.findIndex((c) => c.id === conversation.id)
  if (idx === -1) state.conversations.unshift(conversation)
  else state.conversations[idx] = conversation
}

function ensureThread(state, conversationId) {
  if (!state.messagesByConversation[conversationId]) {
    state.messagesByConversation[conversationId] = { items: [], nextCursor: null, status: 'idle' }
  }
  return state.messagesByConversation[conversationId]
}

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setActiveConversation(state, action) {
      state.activeConversationId = action.payload
    },
    messageReceived(state, action) {
      const message = action.payload
      const thread = ensureThread(state, message.conversation_id)
      if (!thread.items.some((m) => m.id === message.id)) {
        thread.items.push(message)
      }
      const conversation = state.conversations.find((c) => c.id === message.conversation_id)
      if (conversation) {
        conversation.last_message = message
        conversation.last_message_at = message.created_at
        state.conversations = [
          conversation,
          ...state.conversations.filter((c) => c.id !== message.conversation_id),
        ]
      }
    },
    messageUpdatedFromWs(state, action) {
      const message = action.payload
      const thread = state.messagesByConversation[message.conversation_id]
      if (thread) {
        const idx = thread.items.findIndex((m) => m.id === message.id)
        if (idx !== -1) thread.items[idx] = { ...thread.items[idx], ...message }
      }
    },
    messageDeletedFromWs(state, action) {
      const { message_id, conversation_id } = action.payload
      const thread = conversation_id && state.messagesByConversation[conversation_id]
      if (thread) {
        const idx = thread.items.findIndex((m) => m.id === message_id)
        if (idx !== -1) thread.items[idx].is_deleted_for_everyone = true
      }
    },
    reactionUpdatedFromWs(state, action) {
      const { message_id } = action.payload
      for (const thread of Object.values(state.messagesByConversation)) {
        const idx = thread.items.findIndex((m) => m.id === message_id)
        if (idx !== -1) {
          // Reaction detail is refreshed via REST on next fetch; mark dirty flag for UI refresh.
          thread.items[idx]._reactionDirty = true
        }
      }
    },
    typingReceived(state, action) {
      const { conversation_id, user_id, username, is_typing } = action.payload
      if (!state.typingByConversation[conversation_id]) state.typingByConversation[conversation_id] = {}
      if (is_typing) state.typingByConversation[conversation_id][user_id] = username
      else delete state.typingByConversation[conversation_id][user_id]
    },
    presenceReceived(state, action) {
      const { user_id, is_online } = action.payload
      state.onlineUsers[user_id] = is_online
    },
    readReceiptReceived(state, action) {
      const { message_ids } = action.payload
      for (const thread of Object.values(state.messagesByConversation)) {
        thread.items.forEach((m) => {
          if (message_ids.includes(m.id)) m.delivery_status = 'read'
        })
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversations.pending, (state) => {
        state.conversationsStatus = 'loading'
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.conversationsStatus = 'succeeded'
        state.conversations = action.payload.results
      })
      .addCase(fetchConversations.rejected, (state) => {
        state.conversationsStatus = 'failed'
      })
      .addCase(updateConversationPreferences.fulfilled, (state, action) => {
        const conversation = action.payload
        const idx = state.conversations.findIndex((c) => c.id === conversation.id)
        if (idx !== -1) state.conversations[idx] = conversation
        else if (!conversation.is_archived) state.conversations.push(conversation)
        if (conversation.is_archived) {
          state.conversations = state.conversations.filter((c) => c.id !== conversation.id)
        }
        state.conversations = [...state.conversations].sort((a, b) => {
          if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1
          return new Date(b.last_message_at || b.created_at) - new Date(a.last_message_at || a.created_at)
        })
      })
      .addCase(startDirectConversation.fulfilled, (state, action) => {
        upsertConversation(state, action.payload)
        state.activeConversationId = action.payload.id
      })
      .addCase(fetchMessages.pending, (state, action) => {
        const thread = ensureThread(state, action.meta.arg.conversationId)
        thread.status = 'loading'
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        const { conversationId, results, next, cursor } = action.payload
        const thread = ensureThread(state, conversationId)
        const incoming = [...results].reverse()
        thread.items = cursor ? [...incoming, ...thread.items] : incoming
        thread.nextCursor = next
        thread.status = 'succeeded'
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        const message = action.payload
        const thread = ensureThread(state, message.conversation)
        const existingIdx = thread.items.findIndex((m) => m.id === message.id)
        if (existingIdx !== -1) {
          thread.items[existingIdx] = { ...message, conversation_id: message.conversation }
        } else {
          thread.items.push({ ...message, conversation_id: message.conversation })
        }
        const conversation = state.conversations.find((c) => c.id === message.conversation)
        if (conversation) {
          conversation.last_message = message
          conversation.last_message_at = message.created_at
          state.conversations = [conversation, ...state.conversations.filter((c) => c.id !== message.conversation)]
        }
      })
      .addCase(editMessage.fulfilled, (state, action) => {
        const message = action.payload
        const thread = state.messagesByConversation[message.conversation]
        if (thread) {
          const idx = thread.items.findIndex((m) => m.id === message.id)
          if (idx !== -1) thread.items[idx] = { ...message, conversation_id: message.conversation }
        }
      })
      .addCase(deleteMessageForEveryone.fulfilled, (state, action) => {
        const message = action.payload
        const thread = state.messagesByConversation[message.conversation]
        if (thread) {
          const idx = thread.items.findIndex((m) => m.id === message.id)
          if (idx !== -1) thread.items[idx] = { ...message, conversation_id: message.conversation }
        }
      })
      .addCase(deleteMessageForMe.fulfilled, (state, action) => {
        const { messageId, conversationId } = action.payload
        const thread = state.messagesByConversation[conversationId]
        if (thread) thread.items = thread.items.filter((m) => m.id !== messageId)
      })
      .addCase(reactToMessage.fulfilled, (state, action) => {
        const message = action.payload
        const thread = state.messagesByConversation[message.conversation]
        if (thread) {
          const idx = thread.items.findIndex((m) => m.id === message.id)
          if (idx !== -1) thread.items[idx] = { ...message, conversation_id: message.conversation }
        }
      })
      .addCase(markConversationRead.fulfilled, (state, action) => {
        const conversation = state.conversations.find((c) => c.id === action.payload.conversationId)
        if (conversation) conversation.unread_count = 0
      })
  },
})

export const {
  setActiveConversation,
  messageReceived,
  messageUpdatedFromWs,
  messageDeletedFromWs,
  reactionUpdatedFromWs,
  typingReceived,
  presenceReceived,
  readReceiptReceived,
} = chatSlice.actions

export default chatSlice.reducer
