import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

export default function TypingIndicator({ typingUsers }) {
  const names = Object.values(typingUsers || {})
  if (names.length === 0) return null

  const label = names.length === 1 ? `${names[0]} is typing…` : `${names.join(', ')} are typing…`

  return (
    <Box sx={{ px: 2, py: 0.5 }}>
      <Typography variant="caption" color="text.secondary" fontStyle="italic">
        {label}
      </Typography>
    </Box>
  )
}
