import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useParams } from 'react-router-dom'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import UserAvatar from '../components/common/UserAvatar'
import LoadingSpinner from '../components/common/LoadingSpinner'
import { blockUser, fetchContacts, removeContact } from '../redux/slices/contactsSlice'
import { startDirectConversation } from '../redux/slices/chatSlice'
import { formatLastSeen } from '../utils/formatters'

export default function ContactInfoPage() {
  const { contactId } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { contacts, status } = useSelector((state) => state.contacts)
  const contact = contacts.find((c) => c.id === contactId)

  useEffect(() => {
    if (contacts.length === 0) dispatch(fetchContacts())
  }, [dispatch, contacts.length])

  if (status === 'loading' && !contact) return <LoadingSpinner />
  if (!contact) return null

  const user = contact.contact_user

  const handleMessage = async () => {
    const result = await dispatch(startDirectConversation(user.id))
    navigate(`/chats/${result.payload.id}`)
  }

  const handleBlock = async () => {
    await dispatch(blockUser(user.id))
    navigate('/contacts')
  }

  const handleRemove = async () => {
    if (window.confirm(`Remove ${user.username} from contacts?`)) {
      await dispatch(removeContact(contact.id))
      navigate('/contacts')
    }
  }

  return (
    <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center', py: 4, overflowY: 'auto' }}>
      <Paper sx={{ maxWidth: 480, width: '100%', p: 3, height: 'fit-content' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <IconButton onClick={() => navigate(-1)}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" fontWeight={700}>Contact Info</Typography>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 2 }}>
          <UserAvatar src={user.avatar} name={user.username} size={110} />
          <Typography variant="h6" fontWeight={700} sx={{ mt: 2 }}>
            {contact.nickname || user.username}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {user.is_online ? 'online' : formatLastSeen(user.last_seen)}
          </Typography>
        </Box>

        <Divider sx={{ mb: 2 }} />

        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" color="text.secondary">About</Typography>
          <Typography variant="body1">{user.about}</Typography>
        </Box>

        <Button fullWidth variant="contained" sx={{ mb: 1.5 }} onClick={handleMessage}>
          Message
        </Button>
        <Button fullWidth variant="outlined" color="warning" sx={{ mb: 1.5 }} onClick={handleBlock}>
          Block User
        </Button>
        <Button fullWidth variant="outlined" color="error" onClick={handleRemove}>
          Remove Contact
        </Button>
      </Paper>
    </Box>
  )
}
