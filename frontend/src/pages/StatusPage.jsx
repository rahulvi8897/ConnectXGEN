import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import InputBase from '@mui/material/InputBase'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import AddIcon from '@mui/icons-material/Add'
import SearchIcon from '@mui/icons-material/Search'
import VideocamOutlinedIcon from '@mui/icons-material/VideocamOutlined'
import CallOutlinedIcon from '@mui/icons-material/CallOutlined'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined'
import CallMadeIcon from '@mui/icons-material/CallMade'
import CallReceivedIcon from '@mui/icons-material/CallReceived'
import CallMissedIcon from '@mui/icons-material/CallMissed'
import AddCallOutlinedIcon from '@mui/icons-material/AddIcCallOutlined'
import GroupAddOutlinedIcon from '@mui/icons-material/GroupAddOutlined'
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined'
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNoneOutlined'
import HistoryIcon from '@mui/icons-material/History'
import UserAvatar from '../components/common/UserAvatar'
import StatusComposer from '../components/status/StatusComposer'
import StatusViewer from '../components/status/StatusViewer'
import NewCallDialog from '../components/call/NewCallDialog'
import { fetchStatusFeed } from '../redux/slices/statusSlice'
import { fetchCallLogs } from '../redux/slices/callLogSlice'
import { useNavigate } from 'react-router-dom'
import { useStartCall } from '../hooks/useStartCall'
import { formatCallTime, formatDuration, formatMessageTime } from '../utils/formatters'

function callIcon(log) {
  if (log.status !== 'answered') return <CallMissedIcon fontSize="small" color="error" />
  if (log.direction === 'outgoing') return <CallMadeIcon fontSize="small" color="success" />
  return <CallReceivedIcon fontSize="small" color="success" />
}

export default function StatusPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const startCall = useStartCall()
  const { user } = useSelector((state) => state.auth)
  const { items: statusItems } = useSelector((state) => state.status)
  const { items: callLogItems, status: callLogStatus } = useSelector((state) => state.callLog)
  const [callFilter, setCallFilter] = useState('all')
  const [composerOpen, setComposerOpen] = useState(false)
  const [newCallOpen, setNewCallOpen] = useState(false)
  const [viewerGroup, setViewerGroup] = useState(null)
  const [moreAnchor, setMoreAnchor] = useState(null)
  const [securityOpen, setSecurityOpen] = useState(false)

  useEffect(() => {
    dispatch(fetchStatusFeed())
    dispatch(fetchCallLogs())
  }, [dispatch])

  const myPosts = useMemo(() => statusItems.filter((s) => s.user.id === user?.id), [statusItems, user])

  const contactGroups = useMemo(() => {
    const map = new Map()
    statusItems
      .filter((s) => s.user.id !== user?.id)
      .forEach((s) => {
        if (!map.has(s.user.id)) map.set(s.user.id, { user: s.user, posts: [] })
        map.get(s.user.id).posts.push(s)
      })
    return Array.from(map.values())
  }, [statusItems, user])

  const unviewedGroups = contactGroups.filter((g) => g.posts.some((p) => !p.viewed_by_me))
  const viewedGroups = contactGroups.filter((g) => g.posts.every((p) => p.viewed_by_me))

  const callLogs = useMemo(
    () =>
      callFilter === 'missed'
        ? callLogItems.filter((l) => l.direction === 'incoming' && l.status !== 'answered')
        : callLogItems,
    [callLogItems, callFilter]
  )

  const handleMyStatusClick = () => {
    if (myPosts.length === 0) setComposerOpen(true)
    else setViewerGroup({ user, posts: myPosts })
  }

  return (
    <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 3,
          py: 1.5,
          borderBottom: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Typography variant="h6" fontWeight={700} sx={{ flexGrow: 1 }}>
          Overview
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'action.hover', borderRadius: 2, px: 1.5, py: 0.5, width: 220 }}>
          <SearchIcon fontSize="small" />
          <InputBase fullWidth placeholder="Search activities..." />
        </Box>
        <IconButton onClick={() => setNewCallOpen(true)}>
          <VideocamOutlinedIcon />
        </IconButton>
        <IconButton onClick={() => setNewCallOpen(true)}>
          <CallOutlinedIcon />
        </IconButton>
        <IconButton onClick={(e) => setMoreAnchor(e.currentTarget)}>
          <MoreVertIcon />
        </IconButton>
        <Menu anchorEl={moreAnchor} open={Boolean(moreAnchor)} onClose={() => setMoreAnchor(null)}>
          <MenuItem onClick={() => { navigate('/groups/new'); setMoreAnchor(null) }}>
            <ListItemIcon><GroupAddOutlinedIcon fontSize="small" /></ListItemIcon>
            <ListItemText>New group</ListItemText>
          </MenuItem>
          <MenuItem onClick={() => { navigate('/settings'); setMoreAnchor(null) }}>
            <ListItemIcon><SettingsOutlinedIcon fontSize="small" /></ListItemIcon>
            <ListItemText>Settings</ListItemText>
          </MenuItem>
          <MenuItem onClick={() => { navigate('/notifications'); setMoreAnchor(null) }}>
            <ListItemIcon><NotificationsNoneIcon fontSize="small" /></ListItemIcon>
            <ListItemText>Notifications</ListItemText>
          </MenuItem>
          <MenuItem onClick={() => { navigate('/starred'); setMoreAnchor(null) }}>
            <ListItemIcon><HistoryIcon fontSize="small" /></ListItemIcon>
            <ListItemText>Starred messages</ListItemText>
          </MenuItem>
        </Menu>
      </Box>

      <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 3, display: 'flex', gap: 3, flexWrap: 'wrap' }}>
        <Box sx={{ flex: '1 1 420px', minWidth: 320 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
            <Typography variant="subtitle1" fontWeight={700}>
              Recent Status
            </Typography>
          </Box>

          <Stack direction="row" spacing={2.5} sx={{ overflowX: 'auto', pb: 1 }}>
            <Box sx={{ textAlign: 'center', cursor: 'pointer' }} onClick={handleMyStatusClick}>
              <Box sx={{ position: 'relative', width: 64, height: 64 }}>
                <UserAvatar src={user?.avatar} name={user?.username} size={64} />
                <Box
                  onClick={(e) => {
                    e.stopPropagation()
                    setComposerOpen(true)
                  }}
                  sx={{
                    position: 'absolute',
                    bottom: -2,
                    right: -2,
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    borderRadius: '50%',
                    width: 22,
                    height: 22,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '2px solid',
                    borderColor: 'background.paper',
                  }}
                >
                  <AddIcon sx={{ fontSize: 14 }} />
                </Box>
              </Box>
              <Typography variant="caption" fontWeight={600} display="block" sx={{ mt: 0.5, maxWidth: 70 }} noWrap>
                My Status
              </Typography>
              {myPosts.length > 0 && (
                <Typography variant="caption" color="text.secondary" display="block">
                  {formatMessageTime(myPosts[0].created_at)}
                </Typography>
              )}
            </Box>

            {unviewedGroups.map((g) => (
              <Box key={g.user.id} sx={{ textAlign: 'center', cursor: 'pointer' }} onClick={() => setViewerGroup(g)}>
                <UserAvatar src={g.user.avatar} name={g.user.username} size={64} isOnline={g.user.is_online} />
                <Typography variant="caption" fontWeight={600} display="block" sx={{ mt: 0.5, maxWidth: 70 }} noWrap>
                  {g.user.username}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  {formatMessageTime(g.posts[0].created_at)}
                </Typography>
              </Box>
            ))}

            {unviewedGroups.length === 0 && myPosts.length === 0 && contactGroups.length === 0 && (
              <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>
                No status updates from your contacts yet.
              </Typography>
            )}
          </Stack>

          {viewedGroups.length > 0 && (
            <>
              <Typography variant="overline" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
                Viewed updates
              </Typography>
              <Paper variant="outlined" sx={{ borderRadius: 2 }}>
                {viewedGroups.map((g, idx) => (
                  <Box
                    key={g.user.id}
                    onClick={() => setViewerGroup(g)}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.5,
                      px: 2,
                      py: 1.2,
                      cursor: 'pointer',
                      borderBottom: idx < viewedGroups.length - 1 ? 1 : 0,
                      borderColor: 'divider',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    <UserAvatar src={g.user.avatar} name={g.user.username} size={40} />
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={600} noWrap>
                        {g.user.username}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatMessageTime(g.posts[0].created_at)}
                      </Typography>
                    </Box>
                    <ChevronRightIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                  </Box>
                ))}
              </Paper>
            </>
          )}
        </Box>

        <Box sx={{ flex: '1 1 340px', minWidth: 300, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
              <Typography variant="subtitle1" fontWeight={700}>
                Call Logs
              </Typography>
              <Stack direction="row" spacing={1}>
                <Chip
                  label="All"
                  size="small"
                  color={callFilter === 'all' ? 'primary' : 'default'}
                  onClick={() => setCallFilter('all')}
                />
                <Chip
                  label="Missed"
                  size="small"
                  color={callFilter === 'missed' ? 'primary' : 'default'}
                  onClick={() => setCallFilter('missed')}
                />
              </Stack>
            </Box>

            <Paper variant="outlined" sx={{ borderRadius: 2 }}>
              {callLogStatus !== 'loading' && callLogs.length === 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>
                  {callFilter === 'missed' ? 'No missed calls.' : 'No calls yet.'}
                </Typography>
              )}
              {callLogs.map((log, idx) => (
                <Box
                  key={log.id}
                  onClick={() => startCall(log.other_party, log.call_type)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    px: 2,
                    py: 1.2,
                    cursor: 'pointer',
                    borderBottom: idx < callLogs.length - 1 ? 1 : 0,
                    borderColor: 'divider',
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                >
                  <UserAvatar src={log.other_party?.avatar} name={log.other_party?.username} size={40} />
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography
                      variant="body2"
                      fontWeight={600}
                      noWrap
                      color={log.status !== 'answered' && log.direction === 'incoming' ? 'error.main' : 'text.primary'}
                    >
                      {log.other_party?.username}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      {callIcon(log)}
                      <Typography variant="caption" color="text.secondary">
                        {formatCallTime(log.created_at)}
                        {log.status === 'answered' ? ` · ${formatDuration(log.duration_seconds)}` : ''}
                      </Typography>
                    </Box>
                  </Box>
                  {log.call_type === 'video' ? <VideocamOutlinedIcon fontSize="small" color="action" /> : <CallOutlinedIcon fontSize="small" color="action" />}
                </Box>
              ))}
            </Paper>
          </Box>

          <Paper
            sx={{
              borderRadius: 3,
              p: 2.5,
              bgcolor: 'primary.dark',
              color: '#fff',
            }}
          >
            <ShieldOutlinedIcon sx={{ fontSize: 28, mb: 1 }} />
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>
              Secure Connectivity
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.85, mb: 2 }}>
              Your calls and status updates are protected by executive-grade end-to-end encryption.
            </Typography>
            <Button
              variant="contained"
              size="small"
              onClick={() => setSecurityOpen(true)}
              sx={{ bgcolor: '#fff', color: 'primary.dark', fontWeight: 700, '&:hover': { bgcolor: 'rgba(255,255,255,0.9)' } }}
            >
              SECURITY CENTER
            </Button>
          </Paper>
        </Box>
      </Box>

      <Box sx={{ position: 'absolute', bottom: 24, right: 24 }}>
        <IconButton
          onClick={() => setNewCallOpen(true)}
          sx={{
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            width: 52,
            height: 52,
            boxShadow: 3,
            '&:hover': { bgcolor: 'primary.dark' },
          }}
        >
          <AddCallOutlinedIcon />
        </IconButton>
      </Box>

      <Dialog open={securityOpen} onClose={() => setSecurityOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Security overview</DialogTitle>
        <DialogContent>
          <Stack spacing={1.5}>
            <Typography variant="body2">ConnectXGEN protects accounts with short-lived JWT access tokens, rotating refresh tokens and server-side role checks.</Typography>
            <Typography variant="body2">Administrative actions and login attempts are recorded in the audit trail, including IP address and user agent.</Typography>
            <Typography variant="body2">Calls use WebRTC peer connections with WebSocket signalling. Deploy behind TLS (HTTPS/WSS) for encrypted transport in production.</Typography>
            <Typography variant="body2" color="text.secondary">Media retention follows your deployment configuration; review <code>MEDIA_ROOT</code> and your storage policy.</Typography>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSecurityOpen(false)}>Close</Button>
          <Button variant="contained" onClick={() => { setSecurityOpen(false); navigate('/settings') }}>Open settings</Button>
        </DialogActions>
      </Dialog>

      <StatusComposer open={composerOpen} onClose={() => setComposerOpen(false)} />
      <NewCallDialog open={newCallOpen} onClose={() => setNewCallOpen(false)} />
      {viewerGroup && (
        <StatusViewer
          group={viewerGroup}
          isOwn={viewerGroup.user.id === user?.id}
          onClose={() => setViewerGroup(null)}
          onExhausted={() => setViewerGroup(null)}
        />
      )}
    </Box>
  )
}
