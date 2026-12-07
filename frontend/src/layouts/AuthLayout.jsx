import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Outlet } from 'react-router-dom'
import BrandLogo from '../components/brand/BrandLogo'

const FEATURES = [
  { title: 'Real-time messaging', text: 'Instant delivery, typing and read receipts.' },
  { title: 'Calls & status', text: 'Voice, video, group calls and 24h status.' },
  { title: 'Secure by design', text: 'JWT sessions, RBAC roles and audit trails.' },
]

export default function AuthLayout() {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        background: 'linear-gradient(135deg, #F1FBF7 0%, #E7F8F1 45%, #DDF4EB 100%)',
      }}
    >
      <Box
        sx={{
          display: { xs: 'none', lg: 'flex' },
          width: '46%',
          position: 'relative',
          overflow: 'hidden',
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: { lg: 6, xl: 8 },
          color: '#fff',
          background: 'radial-gradient(circle at 15% 10%, #0f513d 0%, #083a2c 45%, #041a13 100%)',
        }}
      >
        <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
          <Box className="auth-orb" sx={{ position: 'absolute', top: '-8%', right: '-10%', width: 340, height: 340, borderRadius: '50%', background: 'radial-gradient(circle, rgba(52,211,153,0.30), transparent 65%)', filter: 'blur(6px)' }} />
          <Box className="auth-orb" sx={{ position: 'absolute', bottom: '-14%', left: '-12%', width: 420, height: 420, borderRadius: '50%', background: 'radial-gradient(circle, rgba(110,231,183,0.20), transparent 68%)', animationDelay: '-5s' }} />
          <Box sx={{ position: 'absolute', inset: 0, opacity: 0.35, backgroundImage: 'radial-gradient(rgba(167,243,208,0.35) 1px, transparent 1px)', backgroundSize: '26px 26px', maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.9), transparent 85%)' }} />
        </Box>

        <Box sx={{ position: 'relative', zIndex: 1 }}>
          <Stack direction="row" spacing={2} alignItems="center">
            <Paper elevation={0} sx={{ p: 1, borderRadius: 3.5, background: 'rgba(255,255,255,0.10)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.16)' }}>
              <BrandLogo size={54} glow />
            </Paper>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 1 }}>
                Connect<span style={{ color: '#6EE7B7' }}>XGEN</span>
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(209,250,229,0.65)', letterSpacing: '0.18em', textTransform: 'uppercase', fontWeight: 700 }}>
                Team communication
              </Typography>
            </Box>
          </Stack>

          <Typography variant="h2" sx={{ mt: 8, maxWidth: 460, fontSize: { lg: 44, xl: 52 }, lineHeight: 1.08 }}>
            Conversations that feel <Box component="span" sx={{ color: '#6EE7B7' }}>alive.</Box>
          </Typography>
          <Typography variant="body1" sx={{ mt: 2.5, maxWidth: 440, color: 'rgba(209,250,229,0.72)', lineHeight: 1.7 }}>
            A private, WhatsApp-style workspace with real-time messaging, calls, status updates and
            enterprise-grade role controls.
          </Typography>
        </Box>

        <Stack spacing={2.2} sx={{ position: 'relative', zIndex: 1, maxWidth: 480 }}>
          {FEATURES.map((feature) => (
            <Stack key={feature.title} direction="row" spacing={2} alignItems="flex-start">
              <Box sx={{ mt: 0.6, width: 30, height: 30, borderRadius: 2.5, display: 'grid', placeItems: 'center', background: 'rgba(52,211,153,0.16)', border: '1px solid rgba(110,231,183,0.28)', flexShrink: 0 }}>
                <Box sx={{ width: 8, height: 8, borderRadius: '50%', background: 'linear-gradient(135deg, #a7f3d0, #12b886)', boxShadow: '0 0 12px rgba(52,211,153,0.9)' }} />
              </Box>
              <Box>
                <Typography variant="subtitle2" sx={{ color: '#ECFDF5' }}>{feature.title}</Typography>
                <Typography variant="body2" sx={{ color: 'rgba(209,250,229,0.60)' }}>{feature.text}</Typography>
              </Box>
            </Stack>
          ))}
        </Stack>

        <Typography variant="caption" sx={{ position: 'relative', zIndex: 1, color: 'rgba(209,250,229,0.40)' }}>
          © {new Date().getFullYear()} ConnectXGEN. Built for teams that move fast.
        </Typography>
      </Box>

      <Box
        sx={{
          flexGrow: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: { xs: 2.5, sm: 4 },
          py: 4,
        }}
      >
        <Paper
          elevation={0}
          sx={{
            width: '100%',
            maxWidth: 460,
            p: { xs: 3, sm: 5 },
            borderRadius: 5,
            border: '1px solid rgba(14,124,90,0.10)',
            boxShadow: '0 30px 70px -40px rgba(6,78,59,0.38)',
            background: 'rgba(255,255,255,0.86)',
            backdropFilter: 'blur(18px)',
          }}
        >
          <Box sx={{ display: { xs: 'flex', lg: 'none' }, alignItems: 'center', gap: 1.5, mb: 3 }}>
            <BrandLogo size={42} />
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 900, lineHeight: 1, color: 'text.primary' }}>
                Connect<span style={{ color: '#0E7C5A' }}>XGEN</span>
              </Typography>
              <Typography variant="caption" color="text.secondary">Private team messaging</Typography>
            </Box>
          </Box>
          <Outlet />
        </Paper>
      </Box>
    </Box>
  )
}
