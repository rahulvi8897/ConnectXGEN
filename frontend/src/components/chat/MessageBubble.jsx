import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Paper from '@mui/material/Paper'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import ReplyIcon from '@mui/icons-material/Reply'
import ForwardIcon from '@mui/icons-material/Forward'
import EditIcon from '@mui/icons-material/EditOutlined'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'
import PushPinIcon from '@mui/icons-material/PushPin'
import StarIcon from '@mui/icons-material/Star'
import StarBorderIcon from '@mui/icons-material/StarBorder'
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFileOutlined'
import DownloadIcon from '@mui/icons-material/DownloadOutlined'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import DeliveryTicks from './DeliveryTicks'
import { EMOJI_QUICK_REACTIONS } from '../../constants'
import { formatFileSize, formatMessageTime } from '../../utils/formatters'

function MediaContent({ message }) {
  const { message_type: type, file, file_name: fileName, file_size: fileSize } = message
  if (!file) return null

  if (type === 'image') {
    return (
      <Box component="img" src={file} alt={fileName} sx={{ maxWidth: 280, maxHeight: 320, borderRadius: 1, display: 'block' }} />
    )
  }
  if (type === 'video') {
    return <Box component="video" src={file} controls sx={{ maxWidth: 280, maxHeight: 320, borderRadius: 1 }} />
  }
  if (type === 'audio' || type === 'voice') {
    return <Box component="audio" src={file} controls sx={{ width: 240 }} />
  }
  return (
    <Box
      component="a"
      href={file}
      target="_blank"
      rel="noreferrer"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        p: 1,
        borderRadius: 1,
        bgcolor: 'action.hover',
        textDecoration: 'none',
        color: 'inherit',
        minWidth: 200,
      }}
    >
      <InsertDriveFileIcon color="primary" />
      <Box sx={{ overflow: 'hidden' }}>
        <Typography variant="body2" noWrap>
          {fileName}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {formatFileSize(fileSize)}
        </Typography>
      </Box>
      <DownloadIcon fontSize="small" sx={{ ml: 'auto' }} />
    </Box>
  )
}

export default function MessageBubble({
  message,
  isOutgoing,
  showSender,
  onReply,
  onForward,
  onEdit,
  onDeleteForMe,
  onDeleteForEveryone,
  onReact,
  onTogglePin,
  onToggleStar,
  onOpenMedia,
}) {
  const [anchorEl, setAnchorEl] = useState(null)
  const [emojiAnchorEl, setEmojiAnchorEl] = useState(null)
  const menuOpen = Boolean(anchorEl)

  if (message.is_deleted_for_everyone) {
    return (
      <Box sx={{ display: 'flex', justifyContent: isOutgoing ? 'flex-end' : 'flex-start', px: 2, py: 0.4 }}>
        <Paper
          variant="outlined"
          sx={{ px: 1.5, py: 0.8, borderRadius: 2, fontStyle: 'italic', color: 'text.secondary', bgcolor: 'transparent' }}
        >
          <Typography variant="body2" fontStyle="italic">
            🚫 This message was deleted
          </Typography>
        </Paper>
      </Box>
    )
  }

  return (
    <Box
      sx={{ display: 'flex', justifyContent: isOutgoing ? 'flex-end' : 'flex-start', px: 2, py: 0.4 }}
      onContextMenu={(e) => {
        e.preventDefault()
        setAnchorEl(e.currentTarget)
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 0.5, maxWidth: '68%' }}>
        {!isOutgoing && (
          <IconButton size="small" onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ opacity: 0.4 }}>
            <MoreVertIcon fontSize="small" />
          </IconButton>
        )}
        <Paper
          elevation={0}
          sx={{
            px: 1.5,
            py: 1,
            borderRadius: isOutgoing ? '18px 18px 6px 18px' : '18px 18px 18px 6px',
            background: isOutgoing
              ? (theme) => theme.palette.chatBubble.outgoingGradient || theme.palette.chatBubble.outgoing
              : (theme) => theme.palette.chatBubble.incoming,
            color: isOutgoing ? 'chatBubble.outgoingText' : 'text.primary',
            position: 'relative',
            border: isOutgoing ? 'none' : '1px solid rgba(14,124,90,0.08)',
            boxShadow: isOutgoing ? '0 8px 20px -16px rgba(6,78,59,0.7)' : '0 8px 22px -20px rgba(6,78,59,0.45)',
            maxWidth: '100%',
          }}
        >
          {showSender && !isOutgoing && (
            <Typography variant="caption" color="primary" fontWeight={600} display="block">
              {message.sender?.username}
            </Typography>
          )}

          {message.reply_to && (
            <Box
              sx={{
                borderLeft: 3,
                borderColor: 'primary.main',
                pl: 1,
                mb: 0.5,
                bgcolor: 'action.hover',
                borderRadius: 0.5,
                py: 0.3,
              }}
            >
              <Typography variant="caption" fontWeight={600} color="primary">
                {message.reply_to.sender?.username || 'Unknown'}
              </Typography>
              <Typography variant="caption" display="block" noWrap sx={{ maxWidth: 220 }}>
                {message.reply_to.is_deleted_for_everyone ? 'This message was deleted' : message.reply_to.content || `📎 ${message.reply_to.message_type}`}
              </Typography>
            </Box>
          )}

          {message.is_forwarded && (
            <Typography variant="caption" color="text.secondary" fontStyle="italic" display="block">
              ↪ Forwarded
            </Typography>
          )}

          {message.is_view_once && !isOutgoing ? (
            message.viewed_by_me ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.2, borderRadius: 2, bgcolor: 'action.hover', my: 0.5 }}>
                <LockOutlinedIcon fontSize="small" color="disabled" />
                <Typography variant="body2" color="text.secondary">View-once media opened</Typography>
              </Box>
            ) : (
              <Box
                onClick={() => onOpenMedia?.(message)}
                sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.4, borderRadius: 2, bgcolor: 'action.hover', my: 0.5, cursor: 'pointer' }}
              >
                <VisibilityOutlinedIcon color="primary" />
                <Box>
                  <Typography variant="body2" fontWeight={700}>View once</Typography>
                  <Typography variant="caption" color="text.secondary">Tap to open this media once</Typography>
                </Box>
              </Box>
            )
          ) : (
            <MediaContent message={message} />
          )}

          {message.content && (
            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', mt: message.file ? 0.5 : 0 }}>
              {message.content}
            </Typography>
          )}

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.4, mt: 0.3 }}>
            {message.is_pinned && <PushPinIcon sx={{ fontSize: 12, color: isOutgoing ? 'inherit' : 'text.secondary', opacity: isOutgoing ? 0.8 : 1 }} />}
            {message.is_starred && <StarIcon sx={{ fontSize: 12, color: isOutgoing ? 'inherit' : 'text.secondary', opacity: isOutgoing ? 0.8 : 1 }} />}
            {message.is_edited && (
              <Typography variant="caption" color={isOutgoing ? 'inherit' : 'text.secondary'} sx={{ opacity: isOutgoing ? 0.8 : 1 }}>
                edited
              </Typography>
            )}
            <Typography variant="caption" color={isOutgoing ? 'inherit' : 'text.secondary'} sx={{ opacity: isOutgoing ? 0.8 : 1 }}>
              {formatMessageTime(message.created_at)}
            </Typography>
            {isOutgoing && <DeliveryTicks status={message.delivery_status} />}
          </Box>

          {message.reactions?.length > 0 && (
            <Box sx={{ display: 'flex', gap: 0.3, mt: 0.5, flexWrap: 'wrap' }}>
              {message.reactions.map((r) => (
                <Box
                  key={r.emoji}
                  onClick={() => onReact(message.id, r.emoji)}
                  sx={{
                    fontSize: 12,
                    bgcolor: 'background.paper',
                    borderRadius: 4,
                    px: 0.7,
                    py: 0.1,
                    cursor: 'pointer',
                    border: r.reacted_by_me ? '1px solid' : 'none',
                    borderColor: 'primary.main',
                  }}
                >
                  {r.emoji} {r.count}
                </Box>
              ))}
            </Box>
          )}
        </Paper>
        {isOutgoing && (
          <IconButton size="small" onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ opacity: 0.4 }}>
            <MoreVertIcon fontSize="small" />
          </IconButton>
        )}
      </Box>

      <Menu anchorEl={anchorEl} open={menuOpen} onClose={() => setAnchorEl(null)}>
        <MenuItem
          onClick={(e) => {
            setEmojiAnchorEl(e.currentTarget)
          }}
        >
          <ListItemIcon>😀</ListItemIcon>
          <ListItemText>React</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            onReply(message)
            setAnchorEl(null)
          }}
        >
          <ListItemIcon><ReplyIcon fontSize="small" /></ListItemIcon>
          <ListItemText>Reply</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            onForward(message)
            setAnchorEl(null)
          }}
        >
          <ListItemIcon><ForwardIcon fontSize="small" /></ListItemIcon>
          <ListItemText>Forward</ListItemText>
        </MenuItem>
        {isOutgoing && message.message_type === 'text' && (
          <MenuItem
            onClick={() => {
              onEdit(message)
              setAnchorEl(null)
            }}
          >
            <ListItemIcon><EditIcon fontSize="small" /></ListItemIcon>
            <ListItemText>Edit</ListItemText>
          </MenuItem>
        )}
        <MenuItem
          onClick={() => {
            onTogglePin(message.id)
            setAnchorEl(null)
          }}
        >
          <ListItemIcon><PushPinIcon fontSize="small" /></ListItemIcon>
          <ListItemText>{message.is_pinned ? 'Unpin' : 'Pin'}</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            onToggleStar(message.id)
            setAnchorEl(null)
          }}
        >
          <ListItemIcon>{message.is_starred ? <StarIcon fontSize="small" /> : <StarBorderIcon fontSize="small" />}</ListItemIcon>
          <ListItemText>{message.is_starred ? 'Unstar' : 'Star'}</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            onDeleteForMe(message.id)
            setAnchorEl(null)
          }}
        >
          <ListItemIcon><DeleteOutlineIcon fontSize="small" /></ListItemIcon>
          <ListItemText>Delete for me</ListItemText>
        </MenuItem>
        {isOutgoing && (
          <MenuItem
            onClick={() => {
              onDeleteForEveryone(message.id)
              setAnchorEl(null)
            }}
          >
            <ListItemIcon><DeleteOutlineIcon fontSize="small" color="error" /></ListItemIcon>
            <ListItemText sx={{ color: 'error.main' }}>Delete for everyone</ListItemText>
          </MenuItem>
        )}
      </Menu>

      <Menu anchorEl={emojiAnchorEl} open={Boolean(emojiAnchorEl)} onClose={() => setEmojiAnchorEl(null)}>
        <Box sx={{ display: 'flex', gap: 0.5, px: 1 }}>
          {EMOJI_QUICK_REACTIONS.map((emoji) => (
            <IconButton
              key={emoji}
              size="small"
              onClick={() => {
                onReact(message.id, emoji)
                setEmojiAnchorEl(null)
                setAnchorEl(null)
              }}
            >
              {emoji}
            </IconButton>
          ))}
        </Box>
      </Menu>
    </Box>
  )
}
