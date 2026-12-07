import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import UserMultiSelect from '../components/groups/UserMultiSelect'
import { createGroup } from '../redux/slices/groupsSlice'

export default function CreateGroupPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [members, setMembers] = useState([])
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim() || members.length === 0) return
    setSubmitting(true)
    const result = await dispatch(
      createGroup({ name: name.trim(), description: description.trim(), memberIds: members.map((m) => m.id) })
    )
    setSubmitting(false)
    if (result.meta.requestStatus === 'fulfilled') {
      const conversationId = result.payload.conversation
      navigate(`/chats/${conversationId}`)
    }
  }

  return (
    <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center', py: 4, overflowY: 'auto' }}>
      <Paper sx={{ maxWidth: 480, width: '100%', p: 3, height: 'fit-content' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <IconButton onClick={() => navigate(-1)}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" fontWeight={700}>
            New Group
          </Typography>
        </Box>

        <Box component="form" onSubmit={handleSubmit}>
          <TextField label="Group name" fullWidth required margin="normal" value={name} onChange={(e) => setName(e.target.value)} />
          <TextField
            label="Description"
            fullWidth
            multiline
            rows={2}
            margin="normal"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
            Members
          </Typography>
          <UserMultiSelect selected={members} onChange={setMembers} />

          <Button type="submit" fullWidth variant="contained" size="large" sx={{ mt: 3 }} disabled={submitting || !name.trim() || members.length === 0}>
            Create Group
          </Button>
        </Box>
      </Paper>
    </Box>
  )
}
