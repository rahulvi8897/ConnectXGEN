import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { authApi } from '../../api/auth'
import { usersApi } from '../../api/users'
import { getTokens, setTokens, clearTokens } from '../../utils/tokenStorage'

const existingTokens = getTokens()

const initialState = {
  user: null,
  isAuthenticated: Boolean(existingTokens?.access),
  status: 'idle', // idle | loading | succeeded | failed
  error: null,
}

export const registerUser = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await authApi.register(payload)
    setTokens({ access: data.access, refresh: data.refresh })
    return data.user
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Registration failed')
  }
})

export const loginUser = createAsyncThunk('auth/login', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await authApi.login(payload)
    setTokens({ access: data.access, refresh: data.refresh })
    return data.user
  } catch (err) {
    return rejectWithValue(err.response?.data?.detail || 'Invalid username or password')
  }
})

export const fetchCurrentUser = createAsyncThunk('auth/fetchCurrentUser', async (_, { rejectWithValue }) => {
  try {
    const { data } = await usersApi.getProfile()
    return data
  } catch (err) {
    return rejectWithValue(err.response?.data)
  }
})

export const logoutUser = createAsyncThunk('auth/logout', async () => {
  const tokens = getTokens()
  try {
    if (tokens?.refresh) await authApi.logout(tokens.refresh)
  } catch {
    // Non-fatal: proceed with local logout regardless of server response.
  }
  clearTokens()
})

export const updateProfile = createAsyncThunk('auth/updateProfile', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await usersApi.updateProfile(payload)
    return data
  } catch (err) {
    return rejectWithValue(err.response?.data)
  }
})

export const uploadAvatar = createAsyncThunk('auth/uploadAvatar', async (file, { rejectWithValue }) => {
  try {
    const { data } = await usersApi.uploadAvatar(file)
    return data
  } catch (err) {
    return rejectWithValue(err.response?.data)
  }
})

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionExpired(state) {
      state.user = null
      state.isAuthenticated = false
    },
    setUserPresence(state, action) {
      if (state.user && state.user.id === action.payload.userId) {
        state.user.is_online = action.payload.isOnline
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(registerUser.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.user = action.payload
        state.isAuthenticated = true
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload
      })
      .addCase(loginUser.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.user = action.payload
        state.isAuthenticated = true
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload
        state.isAuthenticated = true
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.user = null
        state.isAuthenticated = false
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null
        state.isAuthenticated = false
        state.status = 'idle'
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload
      })
      .addCase(uploadAvatar.fulfilled, (state, action) => {
        state.user = action.payload
      })
  },
})

export const { sessionExpired, setUserPresence } = authSlice.actions
export default authSlice.reducer
