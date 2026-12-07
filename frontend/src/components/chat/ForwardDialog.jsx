import { useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import Checkbox from '@mui/material/Checkbox'
import Button from '@mui/material/Button'
import InputBase from '@mui/material/InputBase'
import SearchIcon from '@mui/icons-material/Search'
import { toast } from 'react-toastify'
import UserAvatar from '../common/UserAvatar'
import { messagesApi } from '../../api/messages'

export default function ForwardDialog({ message, open, onClose }) {
  const conversations = useSelector((state) => state.chat.conversations)
  const [selected, setSelected] = useState([])
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return conversations.filter((c) => {
      const name = c.conversation_type === 'group' ? c.group?.name : c.other_participant?.username
      return !q || name?.toLowerCase().includes(q)
    })
  }, [conversations, search])

  const toggle = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const handleForward = async () => {
    if (!message || selected.length === 0) return
    setBusy(true)
    try {
      await messagesApi.forward(message.id, selected)
      toast.success(`Forwarded to ${selected.length} chat${selected.length > 1 ? 's' : ''}`)
      setSelected([])
      onClose()
    } catch {
      toast.error('Could not forward this message.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle sx={{ fontWeight: 800 }}>Forward message</DialogTitle>
      <DialogContent sx={{ pt: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'action.hover', borderRadius: 3, px: 1.5, py: 0.6, mb: 1.5 }}>
          <SearchIcon fontSize="small" color="action" />
          <InputBase fullWidth placeholder="Search chats" value={search} onChange={(e) => setSearch(e.target.value)} sx={{ fontSize: 14 }} />
        </Box>
        <List sx={{ maxHeight: 360, overflowY: 'auto' }}>
          {filtered.map((conversation) => {
            const isGroup = conversation.conversation_type === 'group'
            const title = isGroup ? conversation.group?.name : conversation.other_participant?.username
            const avatar = isGroup ? conversation.group?.avatar : conversation.other_participant?.avatar
            return (
              <ListItemButton key={conversation.id} onClick={() => toggle(conversation.id)} sx={{ borderRadius: 3 }}>
                <Checkbox checked={selected.includes(conversation.id)} size="small" sx={{ mr: 0.5 }} />
                <UserAvatar src={avatar} name={title} size={36} />
                <Box sx={{ ml: 1.2, minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={700} noWrap>{title}</Typography>
                  <Typography variant="caption" color="text.secondary">{isGroup ? 'Group' : 'Direct chat'}</Typography>
                </Box>
              </ListItemButton>
            )
          })}
          {filtered.length === 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>No conversations found.</Typography>
          )}
        </List>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={selected.length === 0 || busy} onClick={handleForward}>
          Forward{selected.length ? ` (${selected.length})` : ''}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
