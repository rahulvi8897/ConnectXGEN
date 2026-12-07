import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Alert from '@mui/material/Alert'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { usersApi } from '../api/users'

export default function ChangePasswordPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ old_password: '', new_password: '', confirm_password: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleChange = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess(false)
    if (form.new_password !== form.confirm_password) {
      setError('New passwords do not match.')
      return
    }
    setSaving(true)
    try {
      await usersApi.changePassword({ old_password: form.old_password, new_password: form.new_password })
      setSuccess(true)
      setForm({ old_password: '', new_password: '', confirm_password: '' })
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center', py: 4, overflowY: 'auto' }}>
      <Paper sx={{ maxWidth: 480, width: '100%', p: 3, height: 'fit-content' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
          <IconButton onClick={() => navigate(-1)}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" fontWeight={700}>Change Password</Typography>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>Password updated successfully.</Alert>}

        <Box component="form" onSubmit={handleSubmit}>
          <TextField label="Current password" type="password" fullWidth required margin="normal" value={form.old_password} onChange={handleChange('old_password')} />
          <TextField label="New password" type="password" fullWidth required margin="normal" value={form.new_password} onChange={handleChange('new_password')} helperText="At least 8 characters" />
          <TextField label="Confirm new password" type="password" fullWidth required margin="normal" value={form.confirm_password} onChange={handleChange('confirm_password')} />

          <Button type="submit" fullWidth variant="contained" size="large" sx={{ mt: 3 }} disabled={saving}>
            Update Password
          </Button>
        </Box>
      </Paper>
    </Box>
  )
}
