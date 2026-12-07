import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import InputBase from '@mui/material/InputBase'
import Chip from '@mui/material/Chip'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemAvatar from '@mui/material/ListItemAvatar'
import ListItemText from '@mui/material/ListItemText'
import SearchIcon from '@mui/icons-material/Search'
import UserAvatar from '../common/UserAvatar'
import { usersApi } from '../../api/users'
import { useDebounce } from '../../hooks/useDebounce'

export default function UserMultiSelect({ selected, onChange }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const debouncedQuery = useDebounce(query, 300)

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([])
      return
    }
    usersApi.search(debouncedQuery).then(({ data }) => setResults(data.results))
  }, [debouncedQuery])

  const toggleUser = (user) => {
    const exists = selected.some((u) => u.id === user.id)
    onChange(exists ? selected.filter((u) => u.id !== user.id) : [...selected, user])
  }

  return (
    <Box>
      {selected.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
          {selected.map((u) => (
            <Chip key={u.id} label={u.username} onDelete={() => toggleUser(u)} size="small" />
          ))}
        </Box>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'action.hover', borderRadius: 2, px: 1.5, py: 0.5 }}>
        <SearchIcon fontSize="small" />
        <InputBase fullWidth placeholder="Add members" value={query} onChange={(e) => setQuery(e.target.value)} />
      </Box>
      <List dense sx={{ maxHeight: 240, overflowY: 'auto' }}>
        {results.map((u) => (
          <ListItemButton key={u.id} onClick={() => toggleUser(u)} selected={selected.some((s) => s.id === u.id)}>
            <ListItemAvatar>
              <UserAvatar src={u.avatar} name={u.username} size={36} />
            </ListItemAvatar>
            <ListItemText primary={u.username} />
          </ListItemButton>
        ))}
      </List>
    </Box>
  )
}
