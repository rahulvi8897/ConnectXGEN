import { useEffect, useState } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import InputBase from '@mui/material/InputBase'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemAvatar from '@mui/material/ListItemAvatar'
import ListItemText from '@mui/material/ListItemText'
import Box from '@mui/material/Box'
import SearchIcon from '@mui/icons-material/Search'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import UserAvatar from '../common/UserAvatar'
import { usersApi } from '../../api/users'
import { useDebounce } from '../../hooks/useDebounce'
import { startDirectConversation } from '../../redux/slices/chatSlice'

export default function NewChatDialog({ open, onClose }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const debouncedQuery = useDebounce(query, 300)

  useEffect(() => {
    if (!open) {
      setQuery('')
      setResults([])
    }
  }, [open])

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([])
      return
    }
    usersApi.search(debouncedQuery).then(({ data }) => setResults(data.results))
  }, [debouncedQuery])

  const handleSelect = async (targetUser) => {
    const result = await dispatch(startDirectConversation(targetUser.id))
    onClose()
    navigate(`/chats/${result.payload.id}`)
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>New chat</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'action.hover', borderRadius: 2, px: 1.5, py: 0.5, mb: 1 }}>
          <SearchIcon fontSize="small" />
          <InputBase
            fullWidth
            autoFocus
            placeholder="Search by username, name or email"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </Box>
        <List>
          {results.map((u) => (
            <ListItemButton key={u.id} onClick={() => handleSelect(u)} disabled={u.is_blocked}>
              <ListItemAvatar>
                <UserAvatar src={u.avatar} name={u.username} isOnline={u.is_online} />
              </ListItemAvatar>
              <ListItemText primary={u.username} secondary={u.is_blocked ? 'Blocked' : u.about} />
            </ListItemButton>
          ))}
        </List>
      </DialogContent>
    </Dialog>
  )
}
