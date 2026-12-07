import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'
import Link from '@mui/material/Link'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import CircularProgress from '@mui/material/CircularProgress'
import PersonOutlineIcon from '@mui/icons-material/PersonOutlineOutlined'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import { loginUser } from '../redux/slices/authSlice'

export default function LoginPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { status, error } = useSelector((state) => state.auth)
  const [form, setForm] = useState({ username: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)

  const handleChange = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    const result = await dispatch(loginUser(form))
    if (result.meta.requestStatus === 'fulfilled') navigate('/chats', { replace: true })
  }

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Typography variant="h4" fontWeight={900} gutterBottom sx={{ letterSpacing: '-0.04em' }}>
        Welcome back
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Sign in to continue to your private workspace.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>
          {error}
        </Alert>
      )}

      <TextField
        label="Username"
        fullWidth
        required
        margin="normal"
        value={form.username}
        onChange={handleChange('username')}
        autoFocus
        autoComplete="username"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <PersonOutlineIcon fontSize="small" color="action" />
            </InputAdornment>
          ),
        }}
      />
      <TextField
        label="Password"
        type={showPassword ? 'text' : 'password'}
        fullWidth
        required
        margin="normal"
        value={form.password}
        onChange={handleChange('password')}
        autoComplete="current-password"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <LockOutlinedIcon fontSize="small" color="action" />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <IconButton size="small" onClick={() => setShowPassword((prev) => !prev)} edge="end">
                {showPassword ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />

      <Button
        type="submit"
        fullWidth
        variant="contained"
        size="large"
        disabled={status === 'loading'}
        endIcon={status === 'loading' ? <CircularProgress size={18} color="inherit" /> : <ArrowForwardIcon />}
        sx={{ mt: 3, mb: 2.5, py: 1.4, fontSize: 15 }}
      >
        {status === 'loading' ? 'Signing in' : 'Sign in'}
      </Button>

      <Box sx={{ p: 1.5, borderRadius: 3, bgcolor: 'rgba(18,184,134,0.07)', border: '1px dashed rgba(14,124,90,0.18)', mb: 2 }}>
        <Typography variant="caption" color="text.secondary">
          <strong>Tip:</strong> the first account created on a fresh install becomes the workspace owner and can manage roles, users and audit logs.
        </Typography>
      </Box>

      <Typography variant="body2" textAlign="center">
        Don&apos;t have an account?{' '}
        <Link component={RouterLink} to="/register" fontWeight={800} underline="hover">
          Create one
        </Link>
      </Typography>
    </Box>
  )
}
