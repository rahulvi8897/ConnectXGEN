import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import ImageList from '@mui/material/ImageList'
import ImageListItem from '@mui/material/ImageListItem'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFileOutlined'
import EmptyState from '../components/common/EmptyState'
import LoadingSpinner from '../components/common/LoadingSpinner'
import { messagesApi } from '../api/messages'
import { formatFileSize } from '../utils/formatters'

export default function MediaGalleryPage() {
  const { conversationId } = useParams()
  const navigate = useNavigate()
  const [messages, setMessages] = useState(null)

  useEffect(() => {
    messagesApi.list(conversationId).then(({ data }) => {
      const media = data.results.filter((m) => m.file && !m.is_deleted_for_everyone)
      setMessages(media)
    })
  }, [conversationId])

  const images = messages?.filter((m) => m.message_type === 'image') || []
  const others = messages?.filter((m) => m.message_type !== 'image') || []

  return (
    <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, py: 2 }}>
        <IconButton onClick={() => navigate(-1)}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h6" fontWeight={700}>Media, Links & Docs</Typography>
      </Box>

      <Box sx={{ flexGrow: 1, overflowY: 'auto', px: 2 }}>
        {!messages && <LoadingSpinner />}
        {messages && messages.length === 0 && <EmptyState title="No shared media yet" />}

        {images.length > 0 && (
          <ImageList cols={3} gap={4}>
            {images.map((m) => (
              <ImageListItem key={m.id}>
                <a href={m.file} target="_blank" rel="noreferrer">
                  <img src={m.file} alt={m.file_name} loading="lazy" style={{ width: '100%', height: 120, objectFit: 'cover' }} />
                </a>
              </ImageListItem>
            ))}
          </ImageList>
        )}

        {others.length > 0 && (
          <Box sx={{ mt: 2 }}>
            {others.map((m) => (
              <Box
                key={m.id}
                component="a"
                href={m.file}
                target="_blank"
                rel="noreferrer"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  py: 1.2,
                  borderBottom: 1,
                  borderColor: 'divider',
                  color: 'inherit',
                  textDecoration: 'none',
                }}
              >
                <InsertDriveFileIcon color="primary" />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" noWrap>{m.file_name}</Typography>
                  <Typography variant="caption" color="text.secondary">{formatFileSize(m.file_size)}</Typography>
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Box>
  )
}
