import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Switch from '@mui/material/Switch'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import SearchIcon from '@mui/icons-material/Search'
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined'
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined'
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined'
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined'
import RefreshIcon from '@mui/icons-material/Refresh'
import HistoryIcon from '@mui/icons-material/History'
import BlockIcon from '@mui/icons-material/Block'
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined'
import { toast } from 'react-toastify'
import { adminApi } from '../api/admin'
import UserAvatar from '../components/common/UserAvatar'

const ROLE_OPTIONS = ['owner', 'admin', 'moderator', 'member']
function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function StatCard({ icon, label, value, hint, accent = 'primary.main' }) {
  return (
    <Paper
      elevation={0}
      sx={{
        flex: '1 1 180px',
        minWidth: 170,
        p: 2.2,
        borderRadius: 4,
        border: '1px solid',
        borderColor: 'divider',
        background: (theme) =>
          theme.palette.mode === 'dark'
            ? 'linear-gradient(145deg, rgba(52,211,153,0.10), rgba(255,255,255,0.02))'
            : 'linear-gradient(145deg, #ffffff, #f2fbf7)',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, color: accent, mb: 1 }}>
        {icon}
        <Typography variant="caption" fontWeight={800} sx={{ letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          {label}
        </Typography>
      </Box>
      <Typography variant="h4" fontWeight={900} sx={{ letterSpacing: '-0.04em', lineHeight: 1.1 }}>
        {value}
      </Typography>
      {hint && (
        <Typography variant="caption" color="text.secondary">{hint}</Typography>
      )}
    </Paper>
  )
}

export default function AdminPage() {
  const { user } = useSelector((state) => state.auth)
  const isAdmin = Boolean(user && (user.is_superuser || user.is_staff || ['owner', 'admin'].includes(user.role)))

  const [tab, setTab] = useState(0)
  const [overview, setOverview] = useState(null)
  const [users, setUsers] = useState([])
  const [logins, setLogins] = useState([])
  const [audits, setAudits] = useState([])
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyUser, setBusyUser] = useState(null)

  const loadOverview = useCallback(async () => {
    const { data } = await adminApi.overview()
    setOverview(data)
  }, [])

  const loadUsers = useCallback(async () => {
    const { data } = await adminApi.users({ q: search, role: roleFilter })
    setUsers(data.results || data)
  }, [search, roleFilter])

  const loadLogins = useCallback(async () => {
    const { data } = await adminApi.loginActivity({ q: search })
    setLogins(data.results || data)
  }, [search])

  const loadAudits = useCallback(async () => {
    const { data } = await adminApi.auditLogs({ q: search })
    setAudits(data.results || data)
  }, [search])

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      await Promise.all([loadOverview(), loadUsers(), loadLogins(), loadAudits()])
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not load admin data.')
    } finally {
      setLoading(false)
    }
  }, [loadOverview, loadUsers, loadLogins, loadAudits])

  useEffect(() => {
    if (!isAdmin) return
    loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin])

  useEffect(() => {
    if (!isAdmin) return
    const timeout = setTimeout(() => {
      loadUsers()
      loadLogins()
      loadAudits()
    }, 300)
    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, roleFilter])

  const handleUpdate = async (target, changes) => {
    setBusyUser(target.id)
    try {
      const { data } = await adminApi.updateUser(target.id, changes)
      setUsers((prev) => prev.map((item) => (item.id === data.id ? data : item)))
      toast.success(`Updated ${target.username}`)
      await loadOverview()
      await loadAudits()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Update failed.')
    } finally {
      setBusyUser(null)
    }
  }

  const downloadReport = async () => {
    try {
      const { data } = await adminApi.projectReport()
      const url = URL.createObjectURL(data)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'ConnectXGEN_Project_Report.pdf'
      anchor.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('Project report is not available yet.')
    }
  }

  const totals = useMemo(() => {
    if (!overview) return null
    return [
      {
        icon: <PeopleAltOutlinedIcon fontSize="small" />,
        label: 'Total users',
        value: overview.users.total,
        hint: `${overview.users.online} online · ${overview.users.suspended} suspended`,
      },
      {
        icon: <ForumOutlinedIcon fontSize="small" />,
        label: 'Conversations',
        value: overview.chats.conversations,
        hint: `${overview.chats.direct} direct · ${overview.chats.groups} groups`,
      },
      {
        icon: <HistoryIcon fontSize="small" />,
        label: 'Messages',
        value: overview.chats.messages,
        hint: `${overview.engagement.notifications} notifications`,
      },
      {
        icon: <ShieldOutlinedIcon fontSize="small" />,
        label: 'Audit events today',
        value: overview.security.audit_events_today,
        hint: `${overview.security.login_failed_today} failed logins today`,
      },
    ]
  }, [overview])

  if (!isAdmin) {
    return (
      <Box sx={{ p: 4, width: '100%' }}>
        <Alert severity="warning" sx={{ borderRadius: 3 }}>
          The admin console is restricted to owner, admin and staff accounts.
        </Alert>
      </Box>
    )
  }

  return (
    <Box sx={{ width: '100%', height: '100%', overflowY: 'auto', p: { xs: 2, md: 3.5 } }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: 2.5 }}>
        <Box>
          <Typography variant="h4" fontWeight={900} sx={{ letterSpacing: '-0.04em' }}>
            Admin console
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Role-based access control, account monitoring and audit tracking.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" startIcon={<DownloadOutlinedIcon />} onClick={downloadReport}>
            Project PDF
          </Button>
          <Button variant="contained" startIcon={<RefreshIcon />} onClick={loadAll} disabled={loading}>
            Refresh
          </Button>
        </Stack>
      </Box>

      {totals && (
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mb: 2.5 }}>
          {totals.map((item) => (
            <StatCard key={item.label} {...item} />
          ))}
        </Box>
      )}

      <Paper elevation={0} sx={{ borderRadius: 4, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
        <Tabs value={tab} onChange={(_, value) => setTab(value)} sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Tab label="Users & roles" />
          <Tab label="Login activity" />
          <Tab label="Audit trail" />
        </Tabs>

        <Box sx={{ p: 2, display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          <TextField
            size="small"
            placeholder="Search users, IPs, actions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flexGrow: 1, minWidth: 240, maxWidth: 420 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
          {tab === 0 && (
            <Select size="small" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} displayEmpty sx={{ minWidth: 150 }}>
              <MenuItem value="">All roles</MenuItem>
              {ROLE_OPTIONS.map((role) => (
                <MenuItem key={role} value={role}>{role}</MenuItem>
              ))}
            </Select>
          )}
          {loading && <CircularProgress size={22} sx={{ alignSelf: 'center' }} />}
        </Box>

        {tab === 0 && (
          <TableContainer sx={{ maxHeight: 'calc(100vh - 460px)', minHeight: 280 }}>
            <Table stickyHeader size="small">
              <TableHead>
                <TableRow>
                  <TableCell>User</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Last login</TableCell>
                  <TableCell>Joined</TableCell>
                  <TableCell align="right">Suspend</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map((item) => (
                  <TableRow key={item.id} hover>
                    <TableCell>
                      <Stack direction="row" spacing={1.2} alignItems="center">
                        <UserAvatar src={item.avatar} name={item.username} size={34} />
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={800} noWrap>{item.username}</Typography>
                          <Typography variant="caption" color="text.secondary" noWrap>{item.email}</Typography>
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Select
                        size="small"
                        value={item.role}
                        onChange={(e) => handleUpdate(item, { role: e.target.value })}
                        disabled={busyUser === item.id || (item.is_superuser && item.id !== user.id)}
                        sx={{ minWidth: 118, height: 32, fontSize: 12.5, fontWeight: 700 }}
                      >
                        {ROLE_OPTIONS.map((role) => (
                          <MenuItem key={role} value={role}>{role}</MenuItem>
                        ))}
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.6} flexWrap="wrap">
                        <Chip
                          size="small"
                          label={item.is_online ? 'online' : 'offline'}
                          color={item.is_online ? 'success' : 'default'}
                          variant={item.is_online ? 'filled' : 'outlined'}
                        />
                        {item.is_suspended && <Chip size="small" label="suspended" color="error" icon={<BlockIcon />} />}
                        {item.is_superuser && <Chip size="small" label="superuser" color="secondary" />}
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" display="block">{formatDate(item.last_login)}</Typography>
                      <Typography variant="caption" color="text.secondary">{item.last_login_ip || '—'}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption">{formatDate(item.date_joined)}</Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Switch
                        size="small"
                        checked={item.is_suspended}
                        disabled={busyUser === item.id || item.id === user.id}
                        onChange={(e) => handleUpdate(item, { is_suspended: e.target.checked })}
                      />
                    </TableCell>
                  </TableRow>
                ))}
                {!loading && users.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <Typography variant="body2" color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>
                        No users match your filters.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {tab === 1 && (
          <Box sx={{ maxHeight: 'calc(100vh - 460px)', minHeight: 280, overflowY: 'auto' }}>
            {logins.map((item) => (
              <Box key={item.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2.5, py: 1.4, borderTop: 1, borderColor: 'divider' }}>
                <Box sx={{ width: 34, height: 34, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: item.success ? 'rgba(18,184,134,0.12)' : 'rgba(239,68,68,0.12)', color: item.success ? 'success.main' : 'error.main' }}>
                  {item.success ? <CheckCircleOutlinedIcon fontSize="small" /> : <BlockIcon fontSize="small" />}
                </Box>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={800} noWrap>
                    {item.username || item.user?.username || 'Unknown'} · {item.action}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" noWrap>
                    {item.ip_address || 'no IP'} · {item.role || 'unknown role'}
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                  {formatDate(item.created_at)}
                </Typography>
              </Box>
            ))}
            {!loading && logins.length === 0 && <Typography variant="body2" color="text.secondary" sx={{ p: 3 }}>No login activity yet.</Typography>}
          </Box>
        )}

        {tab === 2 && (
          <Box sx={{ maxHeight: 'calc(100vh - 460px)', minHeight: 280, overflowY: 'auto' }}>
            {audits.map((item) => (
              <Box key={item.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2.5, py: 1.4, borderTop: 1, borderColor: 'divider' }}>
                <Box sx={{ width: 34, height: 34, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: 'rgba(18,184,134,0.12)', color: 'primary.main' }}>
                  <HistoryIcon fontSize="small" />
                </Box>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={800} noWrap>{item.action}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap>
                    {item.actor_username || 'system'} · {item.method} {item.path}
                  </Typography>
                </Box>
                <Chip size="small" label={item.status_code || '—'} color={item.status_code && item.status_code < 400 ? 'success' : 'error'} variant="outlined" />
                <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                  {formatDate(item.created_at)}
                </Typography>
              </Box>
            ))}
            {!loading && audits.length === 0 && <Typography variant="body2" color="text.secondary" sx={{ p: 3 }}>No audit events yet.</Typography>}
          </Box>
        )}
      </Paper>
    </Box>
  )
}
