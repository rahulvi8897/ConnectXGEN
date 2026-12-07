import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Chip from '@mui/material/Chip'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import StarIcon from '@mui/icons-material/Star'
import { messagesApi } from '../api/messages'
import EmptyState from '../components/common/EmptyState'
import LoadingSpinner from '../components/common/LoadingSpinner'
import UserAvatar from '../components/common/UserAvatar'
import { formatMessageTime } from '../utils/formatters'

const PREVIEW_LABELS = {
  image: '📷 Photo',
  video: '🎥 Video',
  audio: '🎵 Audio',
  voice: '🎤 Voice message',
  document: '📄 Document',
}

export default function StarredMessagesPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    messagesApi
      .starred()
      .then(({ data }) => setItems(data.results || data))
      .finally(() => setLoading(false))
  }, [])

  return (
    <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 3, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
        <IconButton onClick={() => navigate(-1)}><ArrowBackIcon /></IconButton>
        <StarIcon color="primary" />
        <Typography variant="h6" fontWeight={800}>Starred messages</Typography>
        <Chip label={items.length} size="small" sx={{ ml: 1 }} />
      </Box>
      <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 2.5 }}>
        {loading && <LoadingSpinner />}
        {!loading && items.length === 0 && (
          <EmptyState
            icon={<StarIcon sx={{ fontSize: 64, opacity: 0.25 }} />}
            title="No starred messages"
            subtitle="Star important messages from any chat to find them here."
          />
        )}
        <Box sx={{ maxWidth: 760, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 1.2 }}>
          {items.map((message) => (
            <Paper
              key={message.id}
              elevation={0}
              onClick={() => navigate(`/chats/${message.conversation}`)}
              sx={{ p: 2, borderRadius: 3, border: '1px solid', borderColor: 'divider', cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 0.8 }}>
                <UserAvatar src={message.sender?.avatar} name={message.sender?.username} size={32} />
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={800} noWrap>{message.sender?.username}</Typography>
                  <Typography variant="caption" color="text.secondary">{formatMessageTime(message.created_at)}</Typography>
                </Box>
                <StarIcon fontSize="small" color="primary" />
              </Box>
              <Typography variant="body2" sx={{ color: 'text.secondary', whiteSpace: 'pre-wrap' }}>
                {message.is_deleted_for_everyone ? 'This message was deleted' : message.content || PREVIEW_LABELS[message.message_type] || 'Attachment'}
              </Typography>
            </Paper>
          ))}
        </Box>
      </Box>
    </Box>
  )
}
