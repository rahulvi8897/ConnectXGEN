import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import InputBase from '@mui/material/InputBase'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Tooltip from '@mui/material/Tooltip'
import PersonAddOutlinedIcon from '@mui/icons-material/PersonAddOutlined'
import BlockIcon from '@mui/icons-material/Block'
import SearchIcon from '@mui/icons-material/Search'
import ContactListItem from '../components/contacts/ContactListItem'
import AddContactDialog from '../components/contacts/AddContactDialog'
import EmptyState from '../components/common/EmptyState'
import LoadingSpinner from '../components/common/LoadingSpinner'
import { fetchContacts, toggleFavoriteContact } from '../redux/slices/contactsSlice'
import { startDirectConversation } from '../redux/slices/chatSlice'

export default function ContactsPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { contacts, status } = useSelector((state) => state.contacts)
  const [tab, setTab] = useState(0)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)

  useEffect(() => {
    dispatch(fetchContacts())
  }, [dispatch])

  const filtered = contacts
    .filter((c) => (tab === 1 ? c.is_favorite : true))
    .filter((c) => (c.contact_user.username || '').toLowerCase().includes(search.toLowerCase()))

  const handleOpenChat = async (contact) => {
    const result = await dispatch(startDirectConversation(contact.contact_user.id))
    navigate(`/chats/${result.payload.id}`)
  }

  return (
    <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2 }}>
        <Typography variant="h6" fontWeight={700}>Contacts</Typography>
        <Box>
          <Tooltip title="Blocked users">
            <IconButton onClick={() => navigate('/blocked')}>
              <BlockIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Add contact">
            <IconButton onClick={() => setDialogOpen(true)}>
              <PersonAddOutlinedIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      <Box sx={{ px: 3, pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'action.hover', borderRadius: 2, px: 1.5, py: 0.5 }}>
          <SearchIcon fontSize="small" />
          <InputBase fullWidth placeholder="Search contacts" value={search} onChange={(e) => setSearch(e.target.value)} />
        </Box>
      </Box>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2 }}>
        <Tab label="All" />
        <Tab label="Favorites" />
      </Tabs>

      <Box sx={{ flexGrow: 1, overflowY: 'auto' }}>
        {status === 'loading' && <LoadingSpinner />}
        {status === 'succeeded' && filtered.length === 0 && (
          <EmptyState title="No contacts" subtitle="Add a contact to get started." />
        )}
        {filtered.map((contact) => (
          <ContactListItem
            key={contact.id}
            contact={contact}
            onOpenInfo={() => navigate(`/contacts/${contact.id}`)}
            onOpenChat={() => handleOpenChat(contact)}
            onToggleFavorite={(id) => dispatch(toggleFavoriteContact(id))}
          />
        ))}
      </Box>

      <AddContactDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </Box>
  )
}
