import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'

export default function LoadingSpinner({ size = 32, fullHeight = true }) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: fullHeight ? '100%' : 'auto',
        width: '100%',
        py: fullHeight ? 0 : 4,
      }}
    >
      <CircularProgress size={size} />
    </Box>
  )
}
