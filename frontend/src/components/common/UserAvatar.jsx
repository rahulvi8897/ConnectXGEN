import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import { getInitials } from '../../utils/formatters'

export default function UserAvatar({ src, name = '', isOnline = false, size = 44, onClick }) {
  const avatar = (
    <Avatar
      src={src || undefined}
      sx={{
        width: size,
        height: size,
        cursor: onClick ? 'pointer' : 'default',
        fontWeight: 800,
        fontSize: Math.max(12, size * 0.34),
        color: '#fff',
        background: 'linear-gradient(135deg, #12B886 0%, #0E7C5A 60%, #064E3B 100%)',
        border: '2px solid',
        borderColor: 'background.paper',
        boxShadow: '0 6px 16px -10px rgba(6,78,59,0.7)',
        '& img': { objectFit: 'cover' },
      }}
      onClick={onClick}
    >
      {!src && getInitials(name || '?')}
    </Avatar>
  )

  if (!isOnline) return avatar

  return (
    <Box sx={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}>
      {avatar}
      <Box
        sx={{
          position: 'absolute',
          right: 1,
          bottom: 1,
          width: Math.max(9, size * 0.24),
          height: Math.max(9, size * 0.24),
          borderRadius: '50%',
          bgcolor: '#22C55E',
          border: '2px solid',
          borderColor: 'background.paper',
          boxShadow: '0 0 0 3px rgba(34,197,94,0.15)',
        }}
      />
    </Box>
  )
}
