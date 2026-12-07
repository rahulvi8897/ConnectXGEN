import { useEffect, useMemo, useState } from 'react'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import ButtonBase from '@mui/material/ButtonBase'
import Button from '@mui/material/Button'
import Badge from '@mui/material/Badge'
import Chip from '@mui/material/Chip'
import AddIcon from '@mui/icons-material/Add'
import ChatIcon from '@mui/icons-material/ChatBubbleOutlineOutlined'
import StatusIcon from '@mui/icons-material/DonutLargeOutlined'
import CallIcon from '@mui/icons-material/CallOutlined'
import ContactsIcon from '@mui/icons-material/ContactsOutlined'
import SettingsIcon from '@mui/icons-material/SettingsOutlined'
import AdminPanelIcon from '@mui/icons-material/AdminPanelSettingsOutlined'
import NotificationsIcon from '@mui/icons-material/NotificationsNoneOutlined'
import Brightness4Icon from '@mui/icons-material/Brightness4Outlined'
import Brightness7Icon from '@mui/icons-material/Brightness7Outlined'
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined'
import StarBorderIcon from '@mui/icons-material/StarBorderOutlined'
import { useNavigate, useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import UserAvatar from '../common/UserAvatar'
import NewChatDialog from '../chat/NewChatDialog'
import BrandLogo from '../brand/BrandLogo'
import { useThemeMode } from '../../contexts/ThemeModeContext'
import { fetchUnreadCount } from '../../redux/slices/notificationsSlice'
import { logoutUser } from '../../redux/slices/authSlice'

const ROLE_LABELS = { owner: 'Owner', admin: 'Admin', moderator: 'Moderator', member: 'Member' }

export default function NavRail() {
  const navigate = useNavigate()
  const location = useLocation()
  const dispatch = useDispatch()
  const { mode, toggleMode } = useThemeMode()
  const { user } = useSelector((state) => state.auth)
  const unreadCount = useSelector((state) => state.notifications.unreadCount)
  const [newChatOpen, setNewChatOpen] = useState(false)

  useEffect(() => {
    dispatch(fetchUnreadCount())
  }, [dispatch])

  const isActive = (path) => location.pathname.startsWith(path)
  const isAdmin = useMemo(
    () => Boolean(user && (user.is_superuser || user.is_staff || ['owner', 'admin'].includes(user.role))),
    [user]
  )

  const items = [
    { path: '/chats', icon: <ChatIcon />, label: 'Chats' },
    { path: '/status', icon: <StatusIcon />, label: 'Status' },
    { path: '/calls', icon: <CallIcon />, label: 'Calls' },
    { path: '/contacts', icon: <ContactsIcon />, label: 'Contacts' },
    { path: '/starred', icon: <StarBorderIcon />, label: 'Starred' },
    { path: '/notifications', icon: <NotificationsIcon />, label: 'Notifications', badge: unreadCount },
    { path: '/settings', icon: <SettingsIcon />, label: 'Settings' },
  ]

  if (isAdmin) items.push({ path: '/admin', icon: <AdminPanelIcon />, label: 'Admin console' })

  const handleLogout = async () => {
    await dispatch(logoutUser())
    navigate('/login', { replace: true })
  }

  return (
    <Box
      sx={{
        width: 256,
        flexShrink: 0,
        background: (theme) =>
          theme.palette.mode === 'dark'
            ? 'linear-gradient(180deg, #08251c 0%, #06130f 100%)'
            : 'linear-gradient(180deg, #FFFFFF 0%, #F3FBF7 100%)',
        borderRight: 1,
        borderColor: 'divider',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: 'radial-gradient(circle at 20% 0%, rgba(18,184,134,0.10), transparent 42%)',
        },
      }}
    >
      <Box sx={{ px: 2.5, pt: 2.5, pb: 2, display: 'flex', alignItems: 'center', gap: 1.4, position: 'relative' }}>
        <BrandLogo size={42} glow />
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 1.05 }}>
            Connect<span style={{ color: '#0E7C5A' }}>XGEN</span>
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ letterSpacing: '0.12em', textTransform: 'uppercase', fontSize: 9.5, fontWeight: 800 }}>
            Workspace
          </Typography>
        </Box>
      </Box>

      <Stack spacing={0.6} sx={{ px: 1.5, flexGrow: 1, position: 'relative', overflowY: 'auto', py: 1 }}>
        {items.map((item) => {
          const active = isActive(item.path)
          return (
            <ButtonBase
              key={item.path}
              onClick={() => navigate(item.path)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                px: 1.6,
                py: 1.05,
                borderRadius: 3,
                justifyContent: 'flex-start',
                color: active ? 'primary.main' : 'text.primary',
                background: active
                  ? (theme) => theme.palette.mode === 'dark'
                    ? 'linear-gradient(90deg, rgba(52,211,153,0.20), rgba(52,211,153,0.04))'
                    : 'linear-gradient(90deg, rgba(14,124,90,0.14), rgba(18,184,134,0.03))'
                  : 'transparent',
                boxShadow: active ? 'inset 3px 0 0 #12B886' : 'none',
                fontWeight: active ? 800 : 600,
                transition: 'background 160ms ease, transform 160ms ease',
                '&:hover': { bgcolor: active ? undefined : 'action.hover', transform: 'translateX(2px)' },
                '& svg': { fontSize: 21 },
              }}
            >
              {item.badge > 0 ? (
                <Badge badgeContent={item.badge} color="error" max={99}>
                  {item.icon}
                </Badge>
              ) : (
                item.icon
              )}
              <Typography variant="body2" fontWeight="inherit" noWrap sx={{ fontSize: 13.5 }}>
                {item.label}
              </Typography>
              {item.path === '/admin' && (
                <Chip
                  label="RBAC"
                  size="small"
                  sx={{ ml: 'auto', height: 18, fontSize: 9.5, bgcolor: 'rgba(18,184,134,0.12)', color: 'primary.main' }}
                />
              )}
            </ButtonBase>
          )
        })}
      </Stack>

      <Stack spacing={1} sx={{ px: 1.5, pb: 1.5, position: 'relative' }}>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setNewChatOpen(true)}
          sx={{
            borderRadius: 3,
            py: 1.05,
            textTransform: 'none',
            fontWeight: 800,
            background: 'linear-gradient(135deg, #0E7C5A 0%, #12B886 100%)',
            '&:hover': { background: 'linear-gradient(135deg, #0B6B4F 0%, #0FA778 100%)' },
          }}
        >
          New chat
        </Button>
        <ButtonBase
          onClick={toggleMode}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            px: 1.6,
            py: 0.9,
            borderRadius: 3,
            justifyContent: 'flex-start',
            color: 'text.secondary',
            '&:hover': { bgcolor: 'action.hover' },
          }}
        >
          {mode === 'dark' ? <Brightness7Icon fontSize="small" /> : <Brightness4Icon fontSize="small" />}
          <Typography variant="body2" fontWeight={600}>{mode === 'dark' ? 'Light mode' : 'Dark mode'}</Typography>
        </ButtonBase>
      </Stack>

      <Box
        sx={{
          borderTop: 1,
          borderColor: 'divider',
          p: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          position: 'relative',
          background: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(14,124,90,0.03)',
        }}
      >
        <ButtonBase
          onClick={() => navigate('/profile')}
          sx={{ display: 'flex', alignItems: 'center', gap: 1.2, flexGrow: 1, minWidth: 0, borderRadius: 3, p: 0.5, justifyContent: 'flex-start' }}
        >
          <UserAvatar src={user?.avatar} name={user?.username} size={40} isOnline />
          <Box sx={{ minWidth: 0, textAlign: 'left' }}>
            <Typography variant="body2" fontWeight={800} noWrap>
              {user?.first_name && user?.last_name ? `${user.first_name} ${user.last_name}` : user?.username}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', maxWidth: 118 }}>
              {ROLE_LABELS[user?.role] || 'Member'}
            </Typography>
          </Box>
        </ButtonBase>
        <ButtonBase
          onClick={handleLogout}
          sx={{ p: 1, borderRadius: 2.5, color: 'text.secondary', '&:hover': { bgcolor: 'rgba(239,68,68,0.10)', color: 'error.main' } }}
          aria-label="Log out"
        >
          <LogoutOutlinedIcon fontSize="small" />
        </ButtonBase>
      </Box>

      <NewChatDialog open={newChatOpen} onClose={() => setNewChatOpen(false)} />
    </Box>
  )
}
