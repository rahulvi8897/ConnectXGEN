import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useParams } from 'react-router-dom'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemAvatar from '@mui/material/ListItemAvatar'
import ListItemText from '@mui/material/ListItemText'
import Chip from '@mui/material/Chip'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import EditIcon from '@mui/icons-material/EditOutlined'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera'
import UserAvatar from '../components/common/UserAvatar'
import LoadingSpinner from '../components/common/LoadingSpinner'
import UserMultiSelect from '../components/groups/UserMultiSelect'
import { groupsApi } from '../api/groups'
import {
  addGroupMembers,
  fetchGroupDetail,
  leaveGroup,
  removeGroupMember,
  updateGroup,
} from '../redux/slices/groupsSlice'

export default function GroupInfoPage() {
  const { groupId } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const currentUserId = useSelector((state) => state.auth.user?.id)
  const group = useSelector((state) => state.groups.activeGroup)
  const fileInputRef = useRef(null)

  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [memberMenu, setMemberMenu] = useState({ anchor: null, member: null })
  const [addMembersOpen, setAddMembersOpen] = useState(false)
  const [newMembers, setNewMembers] = useState([])

  useEffect(() => {
    dispatch(fetchGroupDetail(groupId))
  }, [dispatch, groupId])

  useEffect(() => {
    if (group) {
      setName(group.name)
      setDescription(group.description || '')
    }
  }, [group])

  if (!group) return <LoadingSpinner />

  const myMembership = group.members?.find((m) => m.user.id === currentUserId)
  const isAdmin = Boolean(myMembership?.is_admin)

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    await groupsApi.uploadAvatar(groupId, file)
    dispatch(fetchGroupDetail(groupId))
  }

  const handleSaveInfo = async () => {
    await dispatch(updateGroup({ groupId, payload: { name, description } }))
    setEditing(false)
  }

  const handleLeave = async () => {
    if (window.confirm('Leave this group?')) {
      await dispatch(leaveGroup(groupId))
      navigate('/chats')
    }
  }

  const handleRemoveMember = async (userId) => {
    await dispatch(removeGroupMember({ groupId, userId }))
    setMemberMenu({ anchor: null, member: null })
  }

  const handleToggleAdmin = async (userId, makeAdmin) => {
    await groupsApi.setAdmin(groupId, userId, makeAdmin)
    dispatch(fetchGroupDetail(groupId))
    setMemberMenu({ anchor: null, member: null })
  }

  const handleAddMembers = async () => {
    await dispatch(addGroupMembers({ groupId, memberIds: newMembers.map((m) => m.id) }))
    setAddMembersOpen(false)
    setNewMembers([])
  }

  return (
    <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center', py: 4, overflowY: 'auto' }}>
      <Paper sx={{ maxWidth: 480, width: '100%', p: 3, height: 'fit-content' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <IconButton onClick={() => navigate(-1)}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" fontWeight={700}>
            Group Info
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 2 }}>
          <Box sx={{ position: 'relative' }}>
            <UserAvatar src={group.avatar} name={group.name} size={96} />
            {isAdmin && (
              <IconButton
                size="small"
                onClick={() => fileInputRef.current?.click()}
                sx={{ position: 'absolute', bottom: 0, right: 0, bgcolor: 'primary.main', color: '#fff', '&:hover': { bgcolor: 'primary.dark' } }}
              >
                <PhotoCameraIcon fontSize="small" />
              </IconButton>
            )}
            <input type="file" hidden ref={fileInputRef} accept="image/*" onChange={handleAvatarChange} />
          </Box>

          {editing ? (
            <Box sx={{ width: '100%', mt: 2 }}>
              <TextField label="Group name" fullWidth value={name} onChange={(e) => setName(e.target.value)} margin="dense" />
              <TextField label="Description" fullWidth multiline rows={2} value={description} onChange={(e) => setDescription(e.target.value)} margin="dense" />
              <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                <Button variant="contained" onClick={handleSaveInfo}>Save</Button>
                <Button onClick={() => setEditing(false)}>Cancel</Button>
              </Box>
            </Box>
          ) : (
            <Box sx={{ textAlign: 'center', mt: 1.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, justifyContent: 'center' }}>
                <Typography variant="h6" fontWeight={700}>{group.name}</Typography>
                {isAdmin && (
                  <IconButton size="small" onClick={() => setEditing(true)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                )}
              </Box>
              <Typography variant="body2" color="text.secondary">
                {group.description || 'No description'}
              </Typography>
            </Box>
          )}
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 3, mb: 1 }}>
          <Typography variant="subtitle2">{group.members?.length} Members</Typography>
          {isAdmin && (
            <Button size="small" onClick={() => setAddMembersOpen(true)}>Add members</Button>
          )}
        </Box>

        <List>
          {group.members?.map((membership) => (
            <ListItem
              key={membership.id}
              secondaryAction={
                isAdmin &&
                membership.user.id !== currentUserId && (
                  <IconButton edge="end" onClick={(e) => setMemberMenu({ anchor: e.currentTarget, member: membership })}>
                    <MoreVertIcon fontSize="small" />
                  </IconButton>
                )
              }
            >
              <ListItemAvatar>
                <UserAvatar src={membership.user.avatar} name={membership.user.username} isOnline={membership.user.is_online} />
              </ListItemAvatar>
              <ListItemText primary={membership.user.username} />
              {membership.is_admin && <Chip label="Admin" size="small" color="primary" variant="outlined" />}
            </ListItem>
          ))}
        </List>

        <Button color="error" fullWidth variant="outlined" sx={{ mt: 2 }} onClick={handleLeave}>
          Leave Group
        </Button>

        <Menu anchorEl={memberMenu.anchor} open={Boolean(memberMenu.anchor)} onClose={() => setMemberMenu({ anchor: null, member: null })}>
          <MenuItem onClick={() => handleToggleAdmin(memberMenu.member.user.id, !memberMenu.member.is_admin)}>
            {memberMenu.member?.is_admin ? 'Dismiss as admin' : 'Make group admin'}
          </MenuItem>
          <MenuItem onClick={() => handleRemoveMember(memberMenu.member.user.id)} sx={{ color: 'error.main' }}>
            Remove from group
          </MenuItem>
        </Menu>

        <Dialog open={addMembersOpen} onClose={() => setAddMembersOpen(false)} fullWidth maxWidth="xs">
          <DialogTitle>Add members</DialogTitle>
          <DialogContent>
            <UserMultiSelect selected={newMembers} onChange={setNewMembers} />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAddMembersOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleAddMembers} disabled={newMembers.length === 0}>Add</Button>
          </DialogActions>
        </Dialog>
      </Paper>
    </Box>
  )
}
