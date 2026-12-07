import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemAvatar from '@mui/material/ListItemAvatar'
import ListItemText from '@mui/material/ListItemText'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import VideocamOutlinedIcon from '@mui/icons-material/VideocamOutlined'
import CallOutlinedIcon from '@mui/icons-material/CallOutlined'
import UserAvatar from '../common/UserAvatar'
import EmptyState from '../common/EmptyState'
import { fetchContacts } from '../../redux/slices/contactsSlice'
import { useStartCall } from '../../hooks/useStartCall'

export default function NewCallDialog({ open, onClose }) {
  const dispatch = useDispatch()
  const { contacts, status } = useSelector((state) => state.contacts)
  const startCall = useStartCall()

  useEffect(() => {
    if (open) dispatch(fetchContacts())
  }, [open, dispatch])

  const handleCall = (contact, callType) => {
    startCall(contact.contact_user, callType)
    onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Start a call</DialogTitle>
      <DialogContent>
        {status === 'succeeded' && contacts.length === 0 && (
          <EmptyState title="No contacts yet" subtitle="Add a contact first to be able to call them." />
        )}
        <List>
          {contacts.map((c) => (
            <ListItem
              key={c.id}
              secondaryAction={
                <>
                  <IconButton edge="end" onClick={() => handleCall(c, 'audio')} sx={{ mr: 0.5 }}>
                    <CallOutlinedIcon fontSize="small" />
                  </IconButton>
                  <IconButton edge="end" onClick={() => handleCall(c, 'video')}>
                    <VideocamOutlinedIcon fontSize="small" />
                  </IconButton>
                </>
              }
            >
              <ListItemAvatar>
                <UserAvatar src={c.contact_user?.avatar} name={c.contact_user?.username} isOnline={c.contact_user?.is_online} />
              </ListItemAvatar>
              <ListItemText
                primary={c.nickname || c.contact_user?.username}
                secondary={c.contact_user?.is_online ? 'Online' : 'Offline'}
              />
            </ListItem>
          ))}
        </List>
        {contacts.length === 0 && status !== 'succeeded' && (
          <Typography variant="body2" color="text.secondary" sx={{ p: 2, textAlign: 'center' }}>
            Loading contacts…
          </Typography>
        )}
      </DialogContent>
    </Dialog>
  )
}
