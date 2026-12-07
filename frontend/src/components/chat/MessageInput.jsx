import { useRef, useState } from 'react'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import InputBase from '@mui/material/InputBase'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import EmojiEmotionsOutlinedIcon from '@mui/icons-material/EmojiEmotionsOutlined'
import AttachFileIcon from '@mui/icons-material/AttachFile'
import SendIcon from '@mui/icons-material/Send'
import MicIcon from '@mui/icons-material/Mic'
import StopCircleIcon from '@mui/icons-material/StopCircle'
import CloseIcon from '@mui/icons-material/Close'
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined'
import Tooltip from '@mui/material/Tooltip'
import Popover from '@mui/material/Popover'
import EmojiPicker from 'emoji-picker-react'

export default function MessageInput({ onSend, onTyping, replyingTo, onCancelReply }) {
  const [text, setText] = useState('')
  const [emojiAnchor, setEmojiAnchor] = useState(null)
  const [isRecording, setIsRecording] = useState(false)
  const [viewOnce, setViewOnce] = useState(false)
  const fileInputRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])

  const handleTextChange = (e) => {
    setText(e.target.value)
    onTyping?.(true)
  }

  const handleSendText = () => {
    if (!text.trim()) return
    onSend({ content: text.trim(), messageType: 'text', replyToId: replyingTo?.id })
    setText('')
    onTyping?.(false)
    onCancelReply?.()
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendText()
    }
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    onSend({ file, messageType: 'text', replyToId: replyingTo?.id, isViewOnce: viewOnce })
    setViewOnce(false)
    onCancelReply?.()
    e.target.value = ''
  }

  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop()
      setIsRecording(false)
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      audioChunksRef.current = []
      recorder.ondataavailable = (e) => audioChunksRef.current.push(e.data)
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        const file = new File([blob], `voice-note-${Date.now()}.webm`, { type: 'audio/webm' })
        onSend({ file, messageType: 'voice', replyToId: replyingTo?.id })
        onCancelReply?.()
        stream.getTracks().forEach((track) => track.stop())
      }
      mediaRecorderRef.current = recorder
      recorder.start()
      setIsRecording(true)
    } catch {
      setIsRecording(false)
    }
  }

  return (
    <Box sx={{ borderTop: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
      {replyingTo && (
        <Box sx={{ display: 'flex', alignItems: 'center', px: 2, py: 1, bgcolor: 'action.hover' }}>
          <Box sx={{ flexGrow: 1, borderLeft: 3, borderColor: 'primary.main', pl: 1 }}>
            <Typography variant="caption" fontWeight={600} color="primary">
              Replying to {replyingTo.sender?.username}
            </Typography>
            <Typography variant="caption" display="block" noWrap>
              {replyingTo.content || `📎 ${replyingTo.message_type}`}
            </Typography>
          </Box>
          <IconButton size="small" onClick={onCancelReply}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.5 }}>
        <IconButton onClick={(e) => setEmojiAnchor(e.currentTarget)}>
          <EmojiEmotionsOutlinedIcon />
        </IconButton>
        <Tooltip title={viewOnce ? 'View once enabled' : 'Send media as view once'}>
          <IconButton
            color={viewOnce ? 'primary' : 'default'}
            onClick={() => setViewOnce((prev) => !prev)}
            sx={viewOnce ? { bgcolor: 'rgba(18,184,134,0.12)' } : undefined}
          >
            <VisibilityOffOutlinedIcon />
          </IconButton>
        </Tooltip>
        <IconButton onClick={() => fileInputRef.current?.click()}>
          <AttachFileIcon />
        </IconButton>
        <input type="file" hidden ref={fileInputRef} onChange={handleFileChange} />

        <Paper sx={{ flexGrow: 1, px: 2, py: 0.5, borderRadius: 4 }} variant="outlined">
          <InputBase
            fullWidth
            multiline
            maxRows={4}
            placeholder="Type a message"
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
          />
        </Paper>

        {text.trim() ? (
          <IconButton color="primary" onClick={handleSendText}>
            <SendIcon />
          </IconButton>
        ) : (
          <IconButton color={isRecording ? 'error' : 'default'} onClick={toggleRecording}>
            {isRecording ? <StopCircleIcon /> : <MicIcon />}
          </IconButton>
        )}
      </Box>

      <Popover
        open={Boolean(emojiAnchor)}
        anchorEl={emojiAnchor}
        onClose={() => setEmojiAnchor(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <EmojiPicker
          onEmojiClick={(emojiData) => {
            setText((prev) => prev + emojiData.emoji)
          }}
        />
      </Popover>
    </Box>
  )
}
