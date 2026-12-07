import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Box from '@mui/material/Box'
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutlineOutlined'
import ChatListPanel from '../components/chat/ChatListPanel'
import ChatWindow from '../components/chat/ChatWindow'
import EmptyState from '../components/common/EmptyState'

export default function ChatsPage() {
  const { conversationId } = useParams()
  const conversation = useSelector((state) =>
    state.chat.conversations.find((c) => c.id === conversationId)
  )

  useEffect(() => {
    document.title = conversation
      ? `${conversation.conversation_type === 'group' ? conversation.group?.name : conversation.other_participant?.username} - ConnectXGEN`
      : 'ConnectXGEN'
  }, [conversation])

  return (
    <Box sx={{ display: 'flex', width: '100%', height: '100%' }}>
      <ChatListPanel />
      <Box sx={{ flexGrow: 1, display: { xs: conversationId ? 'flex' : 'none', sm: 'flex' }, minWidth: 0 }}>
        {conversation ? (
          <ChatWindow conversation={conversation} />
        ) : (
          <EmptyState
            icon={<ChatBubbleOutlineIcon sx={{ fontSize: 72, opacity: 0.3 }} />}
            title="Select a chat"
            subtitle="Choose a conversation from the list to start messaging."
          />
        )}
      </Box>
    </Box>
  )
}
