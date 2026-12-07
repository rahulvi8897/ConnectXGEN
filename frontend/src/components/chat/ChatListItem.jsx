import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Badge from '@mui/material/Badge'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import VolumeOffIcon from '@mui/icons-material/VolumeOff'
import PushPinIcon from '@mui/icons-material/PushPin'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import MarkChatUnreadOutlinedIcon from '@mui/icons-material/MarkChatUnreadOutlined'
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined'
import UnarchiveOutlinedIcon from '@mui/icons-material/UnarchiveOutlined'
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import { useSelector } from 'react-redux'
import UserAvatar from '../common/UserAvatar'
import DeliveryTicks from './DeliveryTicks'
import { formatMessageTime } from '../../utils/formatters'

const PREVIEW_LABELS = {
  image: '📷 Photo',
  video: '🎥 Video',
  audio: '🎵 Audio',
  voice: '🎤 Voice message',
  document: '📄 Document',
  system: 'System message',
}

export default function ChatListItem({
  conversation,
  isActive,
  onClick,
  onTogglePin,
  onToggleMute,
  onToggleArchive,
  onViewInfo,
  onMarkUnread,
}) {
  const currentUserId = useSelector((state) => state.auth.user?.id)
  const onlineUsers = useSelector((state) => state.chat.onlineUsers)
  const [anchorEl, setAnchorEl] = useState(null)

  const isGroup = conversation.conversation_type === 'group'
  const title = isGroup ? conversation.group?.name : conversation.other_participant?.username
  const avatarSrc = isGroup ? conversation.group?.avatar : conversation.other_participant?.avatar
  const otherUserId = conversation.other_participant?.id
  const isOnline = !isGroup && (onlineUsers[otherUserId] ?? conversation.other_participant?.is_online)

  const lastMessage = conversation.last_message
  const isOutgoingLast = lastMessage?.sender?.id === currentUserId
  const preview = lastMessage
    ? lastMessage.is_deleted_for_everyone
      ? 'This message was deleted'
      : lastMessage.content || PREVIEW_LABELS[lastMessage.message_type] || `📎 ${lastMessage.message_type}`
    : 'No messages yet'

  const closeMenu = () => setAnchorEl(null)

  return (
    <Box
      onClick={onClick}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: 2,
        py: 1.15,
        cursor: 'pointer',
        bgcolor: isActive ? 'action.selected' : 'transparent',
        position: 'relative',
        '&:hover': { bgcolor: 'action.hover', '& .chat-actions': { opacity: 1 } },
        '&::before': isActive
          ? { content: '""', position: 'absolute', left: 0, top: 10, bottom: 10, width: 3, borderRadius: 9, background: 'linear-gradient(180deg,#34D399,#0E7C5A)' }
          : {},
      }}
    >
      <Box sx={{ position: 'relative' }}>
        <UserAvatar src={avatarSrc} name={title} isOnline={isOnline} size={50} />
        {conversation.is_pinned && (
          <PushPinIcon sx={{ position: 'absolute', bottom: -2, right: -4, fontSize: 14, color: 'primary.main', bgcolor: 'background.paper', borderRadius: '50%', p: 0.2 }} />
        )}
      </Box>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
          <Typography variant="subtitle2" fontWeight={conversation.unread_count > 0 ? 900 : 700} noWrap>
            {title}
          </Typography>
          <Typography variant="caption" color={conversation.unread_count > 0 ? 'primary.main' : 'text.secondary'} sx={{ flexShrink: 0, fontWeight: conversation.unread_count > 0 ? 800 : 500 }}>
            {conversation.last_message_at ? formatMessageTime(conversation.last_message_at) : ''}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4, minWidth: 0 }}>
            {isOutgoingLast && <DeliveryTicks status={lastMessage?.delivery_status} />}
            <Typography variant="body2" color="text.secondary" noWrap sx={{ fontSize: 12.8 }}>
              {preview}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4, flexShrink: 0 }}>
            {conversation.is_muted && <VolumeOffIcon sx={{ fontSize: 15, color: 'text.disabled' }} />}
            {conversation.unread_count > 0 && (
              <Badge
                badgeContent={conversation.unread_count}
                max={99}
                sx={{ '& .MuiBadge-badge': { background: 'linear-gradient(135deg,#12B886,#0E7C5A)', color: '#fff', fontWeight: 800 } }}
              />
            )}
            <IconButton
              className="chat-actions"
              size="small"
              onClick={(e) => {
                e.stopPropagation()
                setAnchorEl(e.currentTarget)
              }}
              sx={{ opacity: 0, transition: 'opacity 120ms ease', p: 0.4 }}
            >
              <MoreVertIcon fontSize="small" />
            </IconButton>
          </Box>
        </Box>
      </Box>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={closeMenu}
        onClick={(e) => e.stopPropagation()}
      >
        <MenuItem onClick={() => { onTogglePin?.(); closeMenu() }}>
          <ListItemIcon><PushPinIcon fontSize="small" /></ListItemIcon>
          <ListItemText>{conversation.is_pinned ? 'Unpin chat' : 'Pin chat'}</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { onToggleMute?.(); closeMenu() }}>
          <ListItemIcon>{conversation.is_muted ? <VolumeUpOutlinedIcon fontSize="small" /> : <VolumeOffIcon fontSize="small" />}</ListItemIcon>
          <ListItemText>{conversation.is_muted ? 'Unmute' : 'Mute notifications'}</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { onToggleArchive?.(); closeMenu() }}>
          <ListItemIcon>{conversation.is_archived ? <UnarchiveOutlinedIcon fontSize="small" /> : <ArchiveOutlinedIcon fontSize="small" />}</ListItemIcon>
          <ListItemText>{conversation.is_archived ? 'Unarchive' : 'Archive chat'}</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { onViewInfo?.(); closeMenu() }}>
          <ListItemIcon><InfoOutlinedIcon fontSize="small" /></ListItemIcon>
          <ListItemText>Chat info</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { onMarkUnread?.(); closeMenu() }}>
          <ListItemIcon><MarkChatUnreadOutlinedIcon fontSize="small" /></ListItemIcon>
          <ListItemText>Mark as unread</ListItemText>
        </MenuItem>
      </Menu>
    </Box>
  )
}
