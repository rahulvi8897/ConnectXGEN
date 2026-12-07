import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { updateProfile } from '../redux/slices/authSlice'

export default function EditProfilePage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  const [form, setForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone_number: user?.phone_number || '',
    about: user?.about || '',
  })
  const [saving, setSaving] = useState(false)

  const handleChange = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    const result = await dispatch(updateProfile(form))
    setSaving(false)
    if (result.meta.requestStatus === 'fulfilled') navigate('/profile')
  }

  return (
    <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center', py: 4, overflowY: 'auto' }}>
      <Paper sx={{ maxWidth: 480, width: '100%', p: 3, height: 'fit-content' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
          <IconButton onClick={() => navigate(-1)}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" fontWeight={700}>Edit Profile</Typography>
        </Box>

        <Box component="form" onSubmit={handleSubmit}>
          <TextField label="First name" fullWidth margin="normal" value={form.first_name} onChange={handleChange('first_name')} />
          <TextField label="Last name" fullWidth margin="normal" value={form.last_name} onChange={handleChange('last_name')} />
          <TextField label="Phone number" fullWidth margin="normal" value={form.phone_number} onChange={handleChange('phone_number')} />
          <TextField label="About" fullWidth multiline rows={2} margin="normal" value={form.about} onChange={handleChange('about')} />

          <Button type="submit" fullWidth variant="contained" size="large" sx={{ mt: 3 }} disabled={saving}>
            Save Changes
          </Button>
        </Box>
      </Paper>
    </Box>
  )
}
