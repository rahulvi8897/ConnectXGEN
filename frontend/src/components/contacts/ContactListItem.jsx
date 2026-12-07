import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import StarIcon from '@mui/icons-material/Star'
import StarBorderIcon from '@mui/icons-material/StarBorder'
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutlineOutlined'
import UserAvatar from '../common/UserAvatar'

export default function ContactListItem({ contact, onOpenInfo, onOpenChat, onToggleFavorite }) {
  const user = contact.contact_user
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: 2,
        py: 1.2,
        cursor: 'pointer',
        '&:hover': { bgcolor: 'action.hover' },
        borderBottom: 1,
        borderColor: 'divider',
      }}
      onClick={onOpenInfo}
    >
      <UserAvatar src={user.avatar} name={contact.nickname || user.username} isOnline={user.is_online} />
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography variant="subtitle2" fontWeight={600} noWrap>
          {contact.nickname || user.username}
        </Typography>
        <Typography variant="body2" color="text.secondary" noWrap>
          {user.about}
        </Typography>
      </Box>
      <IconButton
        onClick={(e) => {
          e.stopPropagation()
          onOpenChat()
        }}
      >
        <ChatBubbleOutlineIcon fontSize="small" />
      </IconButton>
      <IconButton
        onClick={(e) => {
          e.stopPropagation()
          onToggleFavorite(contact.id)
        }}
      >
        {contact.is_favorite ? <StarIcon color="warning" /> : <StarBorderIcon />}
      </IconButton>
    </Box>
  )
}
