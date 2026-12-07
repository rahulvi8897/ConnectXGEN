import { useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
import { toast } from 'react-toastify'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import TextField from '@mui/material/TextField'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined'
import CloseIcon from '@mui/icons-material/Close'
import { postImageStatus, postTextStatus } from '../../redux/slices/statusSlice'

const BACKGROUND_COLORS = ['#0B8C7E', '#7B2D8E', '#C0392B', '#2C3E50', '#B8860B']

export default function StatusComposer({ open, onClose }) {
  const dispatch = useDispatch()
  const fileInputRef = useRef(null)
  const [tab, setTab] = useState('text')
  const [text, setText] = useState('')
  const [background, setBackground] = useState(BACKGROUND_COLORS[0])
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [caption, setCaption] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const reset = () => {
    setTab('text')
    setText('')
    setBackground(BACKGROUND_COLORS[0])
    setFile(null)
    setPreviewUrl(null)
    setCaption('')
  }

  const handleClose = () => {
    reset()
    onClose()
  }

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0]
    if (!selected) return
    setFile(selected)
    setPreviewUrl(URL.createObjectURL(selected))
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      if (tab === 'text') {
        if (!text.trim()) {
          toast.info('Write something first.')
          return
        }
        await dispatch(postTextStatus({ text, backgroundColor: background })).unwrap()
      } else {
        if (!file) {
          toast.info('Choose a photo first.')
          return
        }
        await dispatch(postImageStatus({ file, caption })).unwrap()
      }
      toast.success('Status posted.')
      handleClose()
    } catch {
      toast.error('Could not post your status.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <DialogTitle>Add status update</DialogTitle>
      <Tabs value={tab} onChange={(e, v) => setTab(v)} variant="fullWidth" sx={{ px: 2 }}>
        <Tab value="text" label="Text" />
        <Tab value="image" label="Photo" />
      </Tabs>
      <DialogContent>
        {tab === 'text' ? (
          <>
            <Box
              sx={{
                bgcolor: background,
                borderRadius: 2,
                p: 3,
                minHeight: 140,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mb: 2,
              }}
            >
              <TextField
                variant="standard"
                multiline
                fullWidth
                placeholder="Type a status…"
                value={text}
                onChange={(e) => setText(e.target.value)}
                inputProps={{ maxLength: 700, style: { color: '#fff', textAlign: 'center' } }}
                InputProps={{ disableUnderline: true }}
                autoFocus
              />
            </Box>
            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
              {BACKGROUND_COLORS.map((color) => (
                <Box
                  key={color}
                  onClick={() => setBackground(color)}
                  sx={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    bgcolor: color,
                    cursor: 'pointer',
                    border: background === color ? '2px solid' : '2px solid transparent',
                    borderColor: background === color ? 'text.primary' : 'transparent',
                  }}
                />
              ))}
            </Box>
          </>
        ) : (
          <Box>
            <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleFileChange} />
            {previewUrl ? (
              <Box sx={{ position: 'relative', mb: 2 }}>
                <Box component="img" src={previewUrl} alt="preview" sx={{ width: '100%', maxHeight: 300, objectFit: 'contain', borderRadius: 2 }} />
                <IconButton
                  size="small"
                  onClick={() => {
                    setFile(null)
                    setPreviewUrl(null)
                  }}
                  sx={{ position: 'absolute', top: 4, right: 4, bgcolor: 'rgba(0,0,0,0.5)', color: '#fff' }}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Box>
            ) : (
              <Button
                variant="outlined"
                startIcon={<ImageOutlinedIcon />}
                fullWidth
                sx={{ py: 4, mb: 2 }}
                onClick={() => fileInputRef.current?.click()}
              >
                Choose a photo
              </Button>
            )}
            <TextField
              fullWidth
              placeholder="Add a caption (optional)"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={handleClose}>Cancel</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={submitting}>
          Post
        </Button>
      </DialogActions>
    </Dialog>
  )
}
