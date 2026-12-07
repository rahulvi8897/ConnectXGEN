import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { groupCallStarted } from '../redux/slices/groupCallSlice'

const MAX_OTHER_MEMBERS = 3 // + you = 4 total, matching the backend's mesh cap

/** Returns a function that kicks off an outgoing group call from a group chat. */
export function useStartGroupCall() {
  const dispatch = useDispatch()
  const callStatus = useSelector((state) => state.call.status)
  const groupCallStatus = useSelector((state) => state.groupCall.status)

  return (group, members, callType) => {
    if (callStatus !== 'idle' || groupCallStatus !== 'idle') {
      toast.info("You're already in a call.")
      return
    }
    if (!members || members.length === 0) {
      toast.info('No other members to call.')
      return
    }
    if (members.length > MAX_OTHER_MEMBERS) {
      toast.info(`Group calls support up to ${MAX_OTHER_MEMBERS + 1} people — inviting the first ${MAX_OTHER_MEMBERS}.`)
    }
    dispatch(
      groupCallStarted({
        groupCallId: crypto.randomUUID(),
        groupId: group.id,
        groupName: group.name,
        callType,
        members: members
          .slice(0, MAX_OTHER_MEMBERS)
          .map((m) => ({ id: m.id, username: m.username, avatar: m.avatar })),
      })
    )
  }
}
