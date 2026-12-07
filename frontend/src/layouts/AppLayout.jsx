import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Box from '@mui/material/Box'
import { Outlet } from 'react-router-dom'
import { ChatSocketProvider } from '../contexts/ChatSocketContext'
import NavRail from '../components/layout/NavRail'
import CallManager from '../components/call/CallManager'
import GroupCallManager from '../components/call/GroupCallManager'
import LoadingSpinner from '../components/common/LoadingSpinner'
import { fetchCurrentUser } from '../redux/slices/authSlice'

export default function AppLayout() {
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)

  useEffect(() => {
    if (!user) dispatch(fetchCurrentUser())
  }, [dispatch, user])

  if (!user) {
    return <LoadingSpinner />
  }

  return (
    <ChatSocketProvider>
      <Box sx={{ display: 'flex', height: '100vh', width: '100%', overflow: 'hidden' }}>
        <NavRail />
        <Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex' }}>
          <Outlet />
        </Box>
      </Box>
      <CallManager />
      <GroupCallManager />
    </ChatSocketProvider>
  )
}
