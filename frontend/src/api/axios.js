import axios from 'axios'
import { API_BASE_URL } from '../constants'
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from '../utils/tokenStorage'

const AUTH_FREE_PATHS = ['/auth/login/', '/auth/register/', '/auth/refresh/']

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: { Accept: 'application/json' },
})

// Separate, interceptor-free client so the refresh call itself never triggers this file's 401 handling.
const refreshClient = axios.create({ baseURL: API_BASE_URL })

let onSessionExpired = () => {}
export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler
}

let isRefreshing = false
let pendingQueue = []

function resolveQueue(error, accessToken) {
  pendingQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error)
    else resolve(accessToken)
  })
  pendingQueue = []
}

axiosInstance.interceptors.request.use((config) => {
  const isAuthFree = AUTH_FREE_PATHS.some((path) => config.url?.includes(path))
  if (!isAuthFree) {
    const token = getAccessToken()
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { response, config: originalRequest } = error
    const isAuthFree = AUTH_FREE_PATHS.some((path) => originalRequest?.url?.includes(path))

    if (!response || response.status !== 401 || isAuthFree || originalRequest._retry) {
      return Promise.reject(error)
    }

    const refreshToken = getRefreshToken()
    if (!refreshToken) {
      clearTokens()
      onSessionExpired()
      return Promise.reject(error)
    }

    originalRequest._retry = true

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push({ resolve, reject })
      }).then((newAccessToken) => {
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
        return axiosInstance(originalRequest)
      })
    }

    isRefreshing = true
    try {
      const { data } = await refreshClient.post('/auth/refresh/', { refresh: refreshToken })
      setTokens({ access: data.access, refresh: data.refresh ?? refreshToken })
      resolveQueue(null, data.access)
      originalRequest.headers.Authorization = `Bearer ${data.access}`
      return axiosInstance(originalRequest)
    } catch (refreshError) {
      resolveQueue(refreshError, null)
      clearTokens()
      onSessionExpired()
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  }
)

export default axiosInstance
