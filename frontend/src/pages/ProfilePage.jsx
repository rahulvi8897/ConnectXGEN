import { useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import EditIcon from '@mui/icons-material/EditOutlined'
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera'
import UserAvatar from '../components/common/UserAvatar'
import { uploadAvatar } from '../redux/slices/authSlice'

export default function ProfilePage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  const fileInputRef = useRef(null)

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0]
    if (file) dispatch(uploadAvatar(file))
  }

  if (!user) return null

  return (
    <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center', py: 4, overflowY: 'auto' }}>
      <Paper sx={{ maxWidth: 480, width: '100%', p: 3, height: 'fit-content' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
          <IconButton onClick={() => navigate(-1)}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" fontWeight={700}>Profile</Typography>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 3 }}>
          <Box sx={{ position: 'relative' }}>
            <UserAvatar src={user.avatar} name={user.username} size={110} />
            <IconButton
              size="small"
              onClick={() => fileInputRef.current?.click()}
              sx={{ position: 'absolute', bottom: 0, right: 0, bgcolor: 'primary.main', color: '#fff', '&:hover': { bgcolor: 'primary.dark' } }}
            >
              <PhotoCameraIcon fontSize="small" />
            </IconButton>
            <input type="file" hidden ref={fileInputRef} accept="image/*" onChange={handleAvatarChange} />
          </Box>
          <Typography variant="h6" fontWeight={700} sx={{ mt: 2 }}>
            {user.first_name || user.last_name ? `${user.first_name} ${user.last_name}`.trim() : user.username}
          </Typography>
          <Typography variant="body2" color="text.secondary">@{user.username}</Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1 }} justifyContent="center">
            <Chip size="small" color={['owner', 'admin'].includes(user.role) ? 'primary' : 'default'} label={(user.role || 'member').toUpperCase()} />
            {user.is_suspended && <Chip size="small" color="error" label="SUSPENDED" />}
          </Stack>
        </Box>

        <Divider sx={{ mb: 2 }} />

        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" color="text.secondary">About</Typography>
          <Typography variant="body1">{user.about}</Typography>
        </Box>
        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" color="text.secondary">Email</Typography>
          <Typography variant="body1">{user.email}</Typography>
        </Box>
        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" color="text.secondary">Phone</Typography>
          <Typography variant="body1">{user.phone_number || 'Not set'}</Typography>
        </Box>

        <Button fullWidth variant="contained" startIcon={<EditIcon />} onClick={() => navigate('/profile/edit')}>
          Edit Profile
        </Button>
      </Paper>
    </Box>
  )
}
