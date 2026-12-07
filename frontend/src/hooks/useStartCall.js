import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { callStarted } from '../redux/slices/callSlice'

/** Returns a function that kicks off an outgoing call to another user. */
export function useStartCall() {
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)
  const callStatus = useSelector((state) => state.call.status)

  return (peer, callType) => {
    if (!peer?.id) return
    if (peer.id === user?.id) {
      toast.info("You can't call yourself.")
      return
    }
    if (callStatus !== 'idle') {
      toast.info("You're already in a call.")
      return
    }
    dispatch(
      callStarted({
        callId: crypto.randomUUID(),
        callType,
        peer: { id: peer.id, username: peer.username, avatar: peer.avatar },
      })
    )
  }
}
