import { createContext, useContext } from 'react'
import { useChatSocket } from '../hooks/useChatSocket'

const ChatSocketContext = createContext(null)

export function ChatSocketProvider({ children }) {
  const socket = useChatSocket()
  return <ChatSocketContext.Provider value={socket}>{children}</ChatSocketContext.Provider>
}

export function useChatSocketContext() {
  const ctx = useContext(ChatSocketContext)
  if (!ctx) throw new Error('useChatSocketContext must be used within ChatSocketProvider')
  return ctx
}
