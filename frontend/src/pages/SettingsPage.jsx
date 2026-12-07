import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Divider from '@mui/material/Divider'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import PersonOutlineIcon from '@mui/icons-material/PersonOutlineOutlined'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import Brightness6OutlinedIcon from '@mui/icons-material/Brightness6Outlined'
import BlockIcon from '@mui/icons-material/Block'
import LogoutIcon from '@mui/icons-material/Logout'
import PermContactCalendarOutlinedIcon from '@mui/icons-material/PermContactCalendarOutlined'
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined'
import GroupAddOutlinedIcon from '@mui/icons-material/GroupAddOutlined'
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined'
import StarBorderOutlinedIcon from '@mui/icons-material/StarBorderOutlined'
import HistoryIcon from '@mui/icons-material/History'
import LoginOutlinedIcon from '@mui/icons-material/LoginOutlined'
import { useThemeMode } from '../contexts/ThemeModeContext'
import { logoutUser } from '../redux/slices/authSlice'
import UserAvatar from '../components/common/UserAvatar'
import { usersApi } from '../api/users'

const ROLE_LABELS = { owner: 'Owner', admin: 'Admin', moderator: 'Moderator', member: 'Member' }

function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export default function SettingsPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { mode, toggleMode } = useThemeMode()
  const { user } = useSelector((state) => state.auth)
  const [loginActivity, setLoginActivity] = useState([])
  const isAdmin = Boolean(user && (user.is_superuser || user.is_staff || ['owner', 'admin'].includes(user.role)))

  useEffect(() => {
    usersApi
      .loginActivity()
      .then(({ data }) => setLoginActivity((data.results || data).slice(0, 6)))
      .catch(() => setLoginActivity([]))
  }, [])

  const handleLogout = async () => {
    await dispatch(logoutUser())
    navigate('/login', { replace: true })
  }

  return (
    <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center', py: 4, px: 2, overflowY: 'auto' }}>
      <Box sx={{ maxWidth: 620, width: '100%', display: 'flex', flexDirection: 'column', gap: 2.5, height: 'fit-content' }}>
        <Paper
          elevation={0}
          sx={{
            p: 3,
            borderRadius: 4,
            color: '#fff',
            background: 'linear-gradient(135deg, #064E3B 0%, #0E7C5A 55%, #12B886 100%)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <Box sx={{ position: 'absolute', right: -40, top: -40, width: 180, height: 180, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.10)' }} />
          <Stack direction="row" spacing={2} alignItems="center" sx={{ position: 'relative' }}>
            <UserAvatar src={user?.avatar} name={user?.username} size={64} />
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography variant="h6" fontWeight={900} noWrap>
                {user?.first_name && user?.last_name ? `${user.first_name} ${user.last_name}` : user?.username}
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(209,250,229,0.8)' }} noWrap>{user?.email}</Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                <Chip size="small" label={ROLE_LABELS[user?.role] || 'Member'} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff', fontWeight: 800 }} />
                <Chip size="small" label={user?.is_online ? 'Online' : 'Offline'} sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: '#ECFDF5' }} />
              </Stack>
            </Box>
          </Stack>
        </Paper>

        <Paper elevation={0} sx={{ p: 2, borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
          <Typography variant="subtitle1" fontWeight={800} sx={{ px: 1, pt: 0.5 }}>Settings</Typography>
          <List>
            <ListItemButton onClick={() => navigate('/profile/edit')}>
              <ListItemIcon><PersonOutlineIcon /></ListItemIcon>
              <ListItemText primary="Edit profile" secondary="Name, about and avatar" />
            </ListItemButton>
            <ListItemButton onClick={() => navigate('/settings/change-password')}>
              <ListItemIcon><LockOutlinedIcon /></ListItemIcon>
              <ListItemText primary="Change password" />
            </ListItemButton>
            <ListItemButton onClick={toggleMode}>
              <ListItemIcon><Brightness6OutlinedIcon /></ListItemIcon>
              <ListItemText primary="Appearance" secondary={mode === 'dark' ? 'Dark' : 'Light'} />
            </ListItemButton>
            <Divider sx={{ my: 1 }} />
            <ListItemButton onClick={() => navigate('/contacts')}>
              <ListItemIcon><PermContactCalendarOutlinedIcon /></ListItemIcon>
              <ListItemText primary="Contacts" />
            </ListItemButton>
            <ListItemButton onClick={() => navigate('/groups/new')}>
              <ListItemIcon><GroupAddOutlinedIcon /></ListItemIcon>
              <ListItemText primary="New group" />
            </ListItemButton>
            <ListItemButton onClick={() => navigate('/starred')}>
              <ListItemIcon><StarBorderOutlinedIcon /></ListItemIcon>
              <ListItemText primary="Starred messages" />
            </ListItemButton>
            <ListItemButton onClick={() => navigate('/notifications')}>
              <ListItemIcon><NotificationsNoneOutlinedIcon /></ListItemIcon>
              <ListItemText primary="Notifications" />
            </ListItemButton>
            <ListItemButton onClick={() => navigate('/blocked')}>
              <ListItemIcon><BlockIcon /></ListItemIcon>
              <ListItemText primary="Blocked users" />
            </ListItemButton>
            {isAdmin && (
              <ListItemButton onClick={() => navigate('/admin')}>
                <ListItemIcon><AdminPanelSettingsOutlinedIcon color="primary" /></ListItemIcon>
                <ListItemText primary="Admin console" secondary="Roles, accounts and audit tracking" />
                <Chip size="small" label="RBAC" color="primary" />
              </ListItemButton>
            )}
            <Divider sx={{ my: 1 }} />
            <ListItemButton onClick={handleLogout} sx={{ color: 'error.main' }}>
              <ListItemIcon><LogoutIcon color="error" /></ListItemIcon>
              <ListItemText primary="Log out" />
            </ListItemButton>
          </List>
        </Paper>

        <Paper elevation={0} sx={{ p: 2.5, borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
            <HistoryIcon fontSize="small" color="primary" />
            <Typography variant="subtitle1" fontWeight={800}>Account login activity</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Recent sign-ins and sign-outs tracked for your account.
          </Typography>
          {loginActivity.length === 0 && (
            <Typography variant="body2" color="text.secondary">No login history recorded yet.</Typography>
          )}
          {loginActivity.map((item) => (
            <Box key={item.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.2, py: 1, borderTop: 1, borderColor: 'divider' }}>
              <Box sx={{ width: 30, height: 30, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: item.success ? 'rgba(18,184,134,0.12)' : 'rgba(239,68,68,0.12)', color: item.success ? 'success.main' : 'error.main' }}>
                <LoginOutlinedIcon fontSize="small" />
              </Box>
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography variant="body2" fontWeight={700}>{item.action === 'logout' ? 'Signed out' : 'Signed in'}</Typography>
                <Typography variant="caption" color="text.secondary">{item.ip_address || 'Unknown IP'}</Typography>
              </Box>
              <Typography variant="caption" color="text.secondary">{formatDate(item.created_at)}</Typography>
            </Box>
          ))}
        </Paper>
      </Box>
    </Box>
  )
}
