import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import { useNavigate } from 'react-router-dom'

export default function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
      <Typography variant="h3" fontWeight={700}>404</Typography>
      <Typography color="text.secondary">Page not found</Typography>
      <Button variant="contained" onClick={() => navigate('/')}>Go home</Button>
    </Box>
  )
}
