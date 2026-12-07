import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { toast } from 'react-toastify'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import LinearProgress from '@mui/material/LinearProgress'
import CloseIcon from '@mui/icons-material/Close'
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import UserAvatar from '../common/UserAvatar'
import { deleteStatus, markStatusViewed } from '../../redux/slices/statusSlice'
import { formatMessageTime } from '../../utils/formatters'

export default function StatusViewer({ group, isOwn, onClose, onExhausted }) {
  const dispatch = useDispatch()
  const [index, setIndex] = useState(0)
  const posts = group?.posts ?? []
  const post = posts[index]

  useEffect(() => {
    setIndex(0)
  }, [group?.user?.id])

  useEffect(() => {
    if (post && !post.viewed_by_me && !isOwn) {
      dispatch(markStatusViewed(post.id))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post?.id])

  if (!post) return null

  const goNext = () => {
    if (index < posts.length - 1) setIndex((i) => i + 1)
    else onExhausted ? onExhausted() : onClose()
  }
  const goPrev = () => {
    if (index > 0) setIndex((i) => i - 1)
  }

  const handleDelete = async () => {
    await dispatch(deleteStatus(post.id))
    toast.success('Status deleted.')
    if (posts.length === 1) onClose()
    else setIndex((i) => Math.max(0, i - 1))
  }

  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 2100,
        bgcolor: '#000',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Box sx={{ position: 'relative', width: '100%', maxWidth: 420, height: '92vh', maxHeight: 760, display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ display: 'flex', gap: 0.5, px: 1, pt: 1 }}>
          {posts.map((p, i) => (
            <LinearProgress
              key={p.id}
              variant="determinate"
              value={i < index ? 100 : i === index ? 100 : 0}
              sx={{ flexGrow: 1, height: 3, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.3)' }}
            />
          ))}
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 1.5 }}>
          <UserAvatar src={group.user.avatar} name={group.user.username} size={36} />
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="body2" fontWeight={700} color="#fff" noWrap>
              {isOwn ? 'My Status' : group.user.username}
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
              {formatMessageTime(post.created_at)}
            </Typography>
          </Box>
          {isOwn && (
            <IconButton onClick={handleDelete} sx={{ color: '#fff' }}>
              <DeleteOutlineIcon />
            </IconButton>
          )}
          <IconButton onClick={onClose} sx={{ color: '#fff' }}>
            <CloseIcon />
          </IconButton>
        </Box>

        <Box
          sx={{
            flexGrow: 1,
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: post.status_type === 'text' ? post.background_color || '#0B8C7E' : '#111',
            borderRadius: 2,
            overflow: 'hidden',
            mx: 1,
          }}
        >
          {post.status_type === 'image' ? (
            <Box component="img" src={post.image} alt="" sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
          ) : (
            <Typography variant="h5" fontWeight={700} sx={{ color: '#fff', textAlign: 'center', px: 4 }}>
              {post.text}
            </Typography>
          )}
          {post.status_type === 'image' && post.text && (
            <Typography
              variant="body2"
              sx={{ position: 'absolute', bottom: 12, left: 0, right: 0, textAlign: 'center', color: '#fff', px: 2 }}
            >
              {post.text}
            </Typography>
          )}

          <Box sx={{ position: 'absolute', inset: 0, display: 'flex' }}>
            <Box sx={{ flex: 1, cursor: 'pointer' }} onClick={goPrev} />
            <Box sx={{ flex: 1, cursor: 'pointer' }} onClick={goNext} />
          </Box>

          {index > 0 && (
            <IconButton onClick={goPrev} sx={{ position: 'absolute', left: 8, color: '#fff', bgcolor: 'rgba(0,0,0,0.3)' }}>
              <ArrowBackIosNewIcon fontSize="small" />
            </IconButton>
          )}
          <IconButton onClick={goNext} sx={{ position: 'absolute', right: 8, color: '#fff', bgcolor: 'rgba(0,0,0,0.3)' }}>
            <ArrowForwardIosIcon fontSize="small" />
          </IconButton>
        </Box>

        {isOwn && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, px: 2, py: 1.5 }}>
            <VisibilityOutlinedIcon fontSize="small" sx={{ color: 'rgba(255,255,255,0.7)' }} />
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
              {post.view_count} view{post.view_count === 1 ? '' : 's'}
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  )
}
