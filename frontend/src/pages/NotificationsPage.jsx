import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNoneOutlined'
import NotificationItem from '../components/notifications/NotificationItem'
import EmptyState from '../components/common/EmptyState'
import LoadingSpinner from '../components/common/LoadingSpinner'
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../redux/slices/notificationsSlice'

export default function NotificationsPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { items, status } = useSelector((state) => state.notifications)

  useEffect(() => {
    dispatch(fetchNotifications())
  }, [dispatch])

  const handleClick = (notification) => {
    if (!notification.is_read) dispatch(markNotificationRead(notification.id))
    if (notification.conversation) navigate(`/chats/${notification.conversation}`)
  }

  return (
    <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2 }}>
        <Typography variant="h6" fontWeight={700}>Notifications</Typography>
        <Button size="small" onClick={() => dispatch(markAllNotificationsRead())}>
          Mark all read
        </Button>
      </Box>

      <Box sx={{ flexGrow: 1, overflowY: 'auto' }}>
        {status === 'loading' && <LoadingSpinner />}
        {status === 'succeeded' && items.length === 0 && (
          <EmptyState icon={<NotificationsNoneIcon sx={{ fontSize: 64, opacity: 0.3 }} />} title="No notifications" />
        )}
        {items.map((notification) => (
          <NotificationItem key={notification.id} notification={notification} onClick={() => handleClick(notification)} />
        ))}
      </Box>
    </Box>
  )
}
