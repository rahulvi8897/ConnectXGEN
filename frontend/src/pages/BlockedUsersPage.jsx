import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Button from '@mui/material/Button'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemAvatar from '@mui/material/ListItemAvatar'
import ListItemText from '@mui/material/ListItemText'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import UserAvatar from '../components/common/UserAvatar'
import EmptyState from '../components/common/EmptyState'
import { fetchBlockedUsers, unblockUser } from '../redux/slices/contactsSlice'

export default function BlockedUsersPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { blocked } = useSelector((state) => state.contacts)

  useEffect(() => {
    dispatch(fetchBlockedUsers())
  }, [dispatch])

  return (
    <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center', py: 4, overflowY: 'auto' }}>
      <Box sx={{ maxWidth: 480, width: '100%' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <IconButton onClick={() => navigate(-1)}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" fontWeight={700}>Blocked Users</Typography>
        </Box>

        {blocked.length === 0 && <EmptyState title="No blocked users" subtitle="Users you block will appear here." />}

        <List>
          {blocked.map((entry) => (
            <ListItem
              key={entry.id}
              secondaryAction={
                <Button size="small" onClick={() => dispatch(unblockUser(entry.blocked_user.id))}>
                  Unblock
                </Button>
              }
            >
              <ListItemAvatar>
                <UserAvatar src={entry.blocked_user.avatar} name={entry.blocked_user.username} />
              </ListItemAvatar>
              <ListItemText primary={entry.blocked_user.username} />
            </ListItem>
          ))}
        </List>
      </Box>
    </Box>
  )
}
