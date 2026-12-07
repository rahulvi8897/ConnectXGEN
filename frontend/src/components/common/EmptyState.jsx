import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

export default function EmptyState({ icon, title, subtitle }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        width: '100%',
        color: 'text.secondary',
        textAlign: 'center',
        px: 3,
        py: 6,
        position: 'relative',
      }}
    >
      {icon && (
        <Box
          sx={{
            width: 108,
            height: 108,
            display: 'grid',
            placeItems: 'center',
            borderRadius: '50%',
            mb: 2,
            color: 'primary.main',
            background: 'radial-gradient(circle at 30% 20%, rgba(52,211,153,0.22), rgba(18,184,134,0.06) 70%)',
            border: '1px solid rgba(18,184,134,0.16)',
            '& svg': { opacity: 0.9 },
          }}
        >
          {icon}
        </Box>
      )}
      <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary' }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="body2" sx={{ mt: 0.7, maxWidth: 360, color: 'text.secondary' }}>
          {subtitle}
        </Typography>
      )}
    </Box>
  )
}
