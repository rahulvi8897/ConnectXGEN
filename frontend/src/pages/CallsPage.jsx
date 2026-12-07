import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import VideocamOutlinedIcon from '@mui/icons-material/VideocamOutlined'
import CallOutlinedIcon from '@mui/icons-material/CallOutlined'
import CallMadeIcon from '@mui/icons-material/CallMade'
import CallReceivedIcon from '@mui/icons-material/CallReceived'
import CallMissedIcon from '@mui/icons-material/CallMissed'
import AddIcCallOutlinedIcon from '@mui/icons-material/AddIcCallOutlined'
import UserAvatar from '../components/common/UserAvatar'
import EmptyState from '../components/common/EmptyState'
import LoadingSpinner from '../components/common/LoadingSpinner'
import NewCallDialog from '../components/call/NewCallDialog'
import { fetchCallLogs } from '../redux/slices/callLogSlice'
import { useStartCall } from '../hooks/useStartCall'
import { formatCallTime, formatDuration } from '../utils/formatters'

function callIcon(log) {
  if (log.status !== 'answered') return <CallMissedIcon fontSize="small" color="error" />
  if (log.direction === 'outgoing') return <CallMadeIcon fontSize="small" color="success" />
  return <CallReceivedIcon fontSize="small" color="success" />
}

export default function CallsPage() {
  const dispatch = useDispatch()
  const startCall = useStartCall()
  const { items, status } = useSelector((state) => state.callLog)
  const [filter, setFilter] = useState('all')
  const [newCallOpen, setNewCallOpen] = useState(false)

  useEffect(() => {
    dispatch(fetchCallLogs())
  }, [dispatch])

  const logs = useMemo(
    () => (filter === 'missed' ? items.filter((l) => l.direction === 'incoming' && l.status !== 'answered') : items),
    [items, filter]
  )

  return (
    <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 3,
          py: 1.5,
          borderBottom: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Typography variant="h6" fontWeight={700}>
          Calls
        </Typography>
        <Stack direction="row" spacing={1}>
          <Chip label="All" size="small" color={filter === 'all' ? 'primary' : 'default'} onClick={() => setFilter('all')} />
          <Chip label="Missed" size="small" color={filter === 'missed' ? 'primary' : 'default'} onClick={() => setFilter('missed')} />
        </Stack>
      </Box>

      <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 3, display: 'flex', justifyContent: 'center' }}>
        {status === 'loading' && items.length === 0 ? (
          <LoadingSpinner />
        ) : logs.length === 0 ? (
          <EmptyState
            icon={<CallOutlinedIcon sx={{ fontSize: 64, opacity: 0.3 }} />}
            title={filter === 'missed' ? 'No missed calls' : 'No calls yet'}
            subtitle="Use the call button below to start a real call with a contact."
          />
        ) : (
          <Paper variant="outlined" sx={{ borderRadius: 2, width: '100%', maxWidth: 640, height: 'fit-content' }}>
            {logs.map((log, idx) => (
              <Box
                key={log.id}
                onClick={() => startCall(log.other_party, log.call_type)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  px: 2.5,
                  py: 1.5,
                  cursor: 'pointer',
                  borderBottom: idx < logs.length - 1 ? 1 : 0,
                  borderColor: 'divider',
                  '&:hover': { bgcolor: 'action.hover' },
                }}
              >
                <UserAvatar src={log.other_party?.avatar} name={log.other_party?.username} size={44} />
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography variant="body1" fontWeight={600} noWrap color={log.status !== 'answered' && log.direction === 'incoming' ? 'error.main' : 'text.primary'}>
                    {log.other_party?.username}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    {callIcon(log)}
                    <Typography variant="caption" color="text.secondary">
                      {formatCallTime(log.created_at)}
                      {log.status === 'answered' ? ` · ${formatDuration(log.duration_seconds)}` : ` · ${log.status}`}
                    </Typography>
                  </Box>
                </Box>
                <IconButton onClick={(e) => { e.stopPropagation(); startCall(log.other_party, 'video') }}>
                  <VideocamOutlinedIcon fontSize="small" />
                </IconButton>
                <IconButton onClick={(e) => { e.stopPropagation(); startCall(log.other_party, 'audio') }}>
                  <CallOutlinedIcon fontSize="small" />
                </IconButton>
              </Box>
            ))}
          </Paper>
        )}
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
          <AddIcCallOutlinedIcon />
        </IconButton>
      </Box>

      <NewCallDialog open={newCallOpen} onClose={() => setNewCallOpen(false)} />
    </Box>
  )
}
