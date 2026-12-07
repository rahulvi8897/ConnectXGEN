import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Avatar from '@mui/material/Avatar'
import ChatIcon from '@mui/icons-material/ChatBubble'
import GroupIcon from '@mui/icons-material/Group'
import { formatMessageTime } from '../../utils/formatters'

const ICONS = {
  new_message: <ChatIcon fontSize="small" />,
  added_to_group: <GroupIcon fontSize="small" />,
  group_update: <GroupIcon fontSize="small" />,
  mention: <ChatIcon fontSize="small" />,
}

export default function NotificationItem({ notification, onClick }) {
  return (
    <Box
      onClick={onClick}
      sx={{
        display: 'flex',
        gap: 1.5,
        px: 2,
        py: 1.5,
        cursor: 'pointer',
        bgcolor: notification.is_read ? 'transparent' : 'action.hover',
        '&:hover': { bgcolor: 'action.selected' },
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Avatar sx={{ bgcolor: 'primary.main', width: 40, height: 40 }}>
        {ICONS[notification.notification_type] || <ChatIcon fontSize="small" />}
      </Avatar>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography variant="subtitle2" fontWeight={600} noWrap>
          {notification.title}
        </Typography>
        <Typography variant="body2" color="text.secondary" noWrap>
          {notification.body}
        </Typography>
      </Box>
      <Typography variant="caption" color="text.secondary">
        {formatMessageTime(notification.created_at)}
      </Typography>
    </Box>
  )
}
