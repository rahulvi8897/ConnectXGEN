import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'
import Link from '@mui/material/Link'
import CircularProgress from '@mui/material/CircularProgress'
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined'
import { registerUser } from '../redux/slices/authSlice'

export default function RegisterPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { status, error } = useSelector((state) => state.auth)
  const [form, setForm] = useState({ username: '', email: '', password: '', password_confirm: '' })
  const [formError, setFormError] = useState('')

  const handleChange = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    if (form.password !== form.password_confirm) {
      setFormError('Passwords do not match.')
      return
    }
    const result = await dispatch(registerUser(form))
    if (result.meta.requestStatus === 'fulfilled') navigate('/chats', { replace: true })
  }

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Typography variant="h4" fontWeight={900} gutterBottom sx={{ letterSpacing: '-0.04em' }}>
        Create your account
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Join ConnectXGEN and start real-time conversations in seconds.
      </Typography>

      {(error || formError) && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>
          {formError || (typeof error === 'string' ? error : 'Registration failed. Please check your details.')}
        </Alert>
      )}

      <TextField label="Username" fullWidth required margin="normal" value={form.username} onChange={handleChange('username')} autoFocus autoComplete="username" />
      <TextField label="Email" type="email" fullWidth required margin="normal" value={form.email} onChange={handleChange('email')} autoComplete="email" />
      <TextField label="Password" type="password" fullWidth required margin="normal" value={form.password} onChange={handleChange('password')} helperText="At least 8 characters" autoComplete="new-password" />
      <TextField label="Confirm Password" type="password" fullWidth required margin="normal" value={form.password_confirm} onChange={handleChange('password_confirm')} autoComplete="new-password" />

      <Button
        type="submit"
        fullWidth
        variant="contained"
        size="large"
        disabled={status === 'loading'}
        startIcon={status === 'loading' ? <CircularProgress size={18} color="inherit" /> : <PersonAddAltOutlinedIcon />}
        sx={{ mt: 3, mb: 2, py: 1.4, fontSize: 15 }}
      >
        {status === 'loading' ? 'Creating account' : 'Create account'}
      </Button>

      <Typography variant="body2" textAlign="center">
        Already have an account?{' '}
        <Link component={RouterLink} to="/login" fontWeight={800} underline="hover">
          Sign in
        </Link>
      </Typography>
    </Box>
  )
}
