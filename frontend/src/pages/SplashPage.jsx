import { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import BrandLogo from '../components/brand/BrandLogo'
import { fetchCurrentUser } from '../redux/slices/authSlice'
import { getAccessToken } from '../utils/tokenStorage'

const PARTICLES = [
  { top: '18%', left: '16%', size: 10, delay: '0s', duration: '10s' },
  { top: '24%', left: '78%', size: 16, delay: '-2s', duration: '13s' },
  { top: '68%', left: '20%', size: 14, delay: '-4s', duration: '11s' },
  { top: '74%', left: '82%', size: 9, delay: '-1s', duration: '9s' },
  { top: '44%', left: '8%', size: 6, delay: '-3s', duration: '12s' },
  { top: '58%', left: '92%', size: 7, delay: '-5s', duration: '15s' },
]

export default function SplashPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  useEffect(() => {
    let active = true

    async function bootstrap() {
      const started = Date.now()
      const hasToken = Boolean(getAccessToken())
      if (hasToken) {
        const result = await dispatch(fetchCurrentUser())
        if (!active) return
        await new Promise((resolve) => setTimeout(resolve, Math.max(0, 1900 - (Date.now() - started))))
        navigate(result.meta.requestStatus === 'fulfilled' ? '/chats' : '/login', { replace: true })
        return
      }
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, 1900 - (Date.now() - started))))
      if (active) navigate('/login', { replace: true })
    }

    bootstrap()
    return () => {
      active = false
    }
  }, [dispatch, navigate])

  return (
    <Box
      sx={{
        minHeight: '100vh',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        background: 'radial-gradient(circle at 20% 15%, #0f3d30 0%, #07261d 38%, #04110d 100%)',
        color: '#fff',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          width: 520,
          height: 520,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(52,211,153,0.22) 0%, transparent 65%)',
          filter: 'blur(10px)',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
        }}
      />
      <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {PARTICLES.map((p, idx) => (
          <Box
            key={idx}
            className="splash-particle"
            sx={{
              position: 'absolute',
              top: p.top,
              left: p.left,
              width: p.size,
              height: p.size,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #6ee7b7, #0e7c5a)',
              boxShadow: '0 0 18px rgba(110, 231, 183, 0.7)',
              animationDelay: p.delay,
              animationDuration: p.duration,
            }}
          />
        ))}
      </Box>

      <Box className="splash-scene" sx={{ position: 'relative', width: 260, height: 260, display: 'grid', placeItems: 'center' }}>
        <Box className="splash-glow" sx={{ position: 'absolute', inset: '8%', borderRadius: '50%', bgcolor: 'rgba(52,211,153,0.35)', filter: 'blur(46px)' }} />
        <Box className="splash-ring splash-ring-a" />
        <Box className="splash-ring splash-ring-b" />
        <Box className="splash-ring splash-ring-c" />
        <Box
          className="splash-core"
          sx={{
            position: 'relative',
            width: 148,
            height: 148,
            display: 'grid',
            placeItems: 'center',
            borderRadius: '32px',
          }}
        >
          <BrandLogo size={148} animated glow />
        </Box>
      </Box>

      <Box className="splash-copy" sx={{ textAlign: 'center', px: 3, zIndex: 1 }}>
        <Typography variant="h3" className="splash-title" sx={{ fontWeight: 900, letterSpacing: '-0.05em' }}>
          ConnectXGEN
        </Typography>
        <Typography variant="body1" sx={{ mt: 1, color: 'rgba(209, 250, 229, 0.72)', fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', fontSize: 12 }}>
          Private. Real-time. Connected.
        </Typography>
        <Box
          sx={{
            mt: 4,
            mx: 'auto',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 1,
            px: 2,
            py: 0.9,
            borderRadius: 99,
            bgcolor: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.10)',
          }}
        >
          <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#6EE7B7', boxShadow: '0 0 12px rgba(110,231,183,0.9)' }} />
          <Typography variant="caption" sx={{ color: 'rgba(209,250,229,0.78)', letterSpacing: '0.18em', fontWeight: 800, fontSize: 10 }}>
            SECURE TEAM MESSAGING
          </Typography>
        </Box>
      </Box>
    </Box>
  )
}
