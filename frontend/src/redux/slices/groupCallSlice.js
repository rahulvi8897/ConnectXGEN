import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  status: 'idle', // idle | ringing | connected
  groupCallId: null,
  groupId: null,
  groupName: '',
  callType: 'audio',
  isInitiator: false,
  callId: null, // callee only: pairwise call_id back to the initiator, used to send a reject
  initiator: null, // callee only: { id, username, avatar }
  endedReason: null,
  // Other participants, keyed by user id:
  // { id, username, avatar, callId, connectionStatus: 'connecting'|'connected'|'left'|'declined', offer, answer, remoteCandidates: [] }
  participants: {},
  // User ids I still need to send a mesh offer to (I just joined and these were
  // already in the room). Peers who join *after* me send *me* an offer instead.
  pendingOutgoingOfferUserIds: [],
}

function ensureParticipant(state, peer) {
  if (!state.participants[peer.id]) {
    state.participants[peer.id] = {
      id: peer.id,
      username: peer.username,
      avatar: peer.avatar,
      callId: null,
      connectionStatus: 'connecting',
      offer: null,
      answer: null,
      remoteCandidates: [],
    }
  }
  return state.participants[peer.id]
}

const groupCallSlice = createSlice({
  name: 'groupCall',
  initialState,
  reducers: {
    groupCallStarted(state, action) {
      const { groupCallId, groupId, groupName, callType, members } = action.payload
      Object.assign(state, initialState)
      state.status = 'connected'
      state.groupCallId = groupCallId
      state.groupId = groupId
      state.groupName = groupName
      state.callType = callType
      state.isInitiator = true
      members.forEach((m) => ensureParticipant(state, m))
    },
    groupCallIncoming(state, action) {
      const { callId, groupCallId, groupId, groupName, callType, peer } = action.payload
      Object.assign(state, initialState)
      state.status = 'ringing'
      state.callId = callId
      state.groupCallId = groupCallId
      state.groupId = groupId
      state.groupName = groupName
      state.callType = callType
      state.isInitiator = false
      state.initiator = peer
    },
    groupCallAccepted(state) {
      state.status = 'connected'
    },
    groupCallRosterReceived(state, action) {
      if (action.payload.groupCallId !== state.groupCallId) return
      action.payload.participants.forEach((p) => {
        ensureParticipant(state, p)
        if (!state.pendingOutgoingOfferUserIds.includes(p.id)) state.pendingOutgoingOfferUserIds.push(p.id)
      })
    },
    groupCallPendingOfferSent(state, action) {
      state.pendingOutgoingOfferUserIds = state.pendingOutgoingOfferUserIds.filter((id) => id !== action.payload)
    },
    groupCallOutgoingCallIdAssigned(state, action) {
      const p = state.participants[action.payload.userId]
      if (p) p.callId = action.payload.callId
    },
    groupCallPeerJoined(state, action) {
      if (action.payload.groupCallId !== state.groupCallId) return
      ensureParticipant(state, action.payload.peer)
    },
    groupCallOfferReceived(state, action) {
      const { groupCallId, callId, offer, fromUser } = action.payload
      if (groupCallId !== state.groupCallId) return
      const p = ensureParticipant(state, fromUser)
      p.callId = callId
      p.offer = offer
    },
    groupCallAnswerReceived(state, action) {
      const { groupCallId, callId, answer, fromUserId } = action.payload
      if (groupCallId !== state.groupCallId) return
      const p = state.participants[fromUserId]
      if (p && p.callId === callId) p.answer = answer
    },
    groupCallConnectionEstablished(state, action) {
      const p = state.participants[action.payload.userId]
      if (p) p.connectionStatus = 'connected'
    },
    groupCallIceCandidateReceived(state, action) {
      const { callId, candidate, fromUserId } = action.payload
      const p = state.participants[fromUserId]
      if (p && p.callId === callId) p.remoteCandidates.push(candidate)
    },
    groupCallCandidateConsumed(state, action) {
      const { userId, count } = action.payload
      const p = state.participants[userId]
      if (p) p.remoteCandidates.splice(0, count)
    },
    groupCallPeerLeft(state, action) {
      const { fromUserId, reason } = action.payload
      if (fromUserId != null) delete state.participants[fromUserId]
      else if (reason === 'unavailable') {
        // initiator-side: an invited member never answered/was offline; nothing to remove
        // since they were never added to the participants map.
      }
    },
    groupCallEnded(state, action) {
      Object.assign(state, initialState)
      state.endedReason = action.payload?.reason ?? null
    },
    groupCallReset() {
      return initialState
    },
  },
})

export const {
  groupCallStarted,
  groupCallIncoming,
  groupCallAccepted,
  groupCallRosterReceived,
  groupCallPendingOfferSent,
  groupCallOutgoingCallIdAssigned,
  groupCallPeerJoined,
  groupCallOfferReceived,
  groupCallAnswerReceived,
  groupCallConnectionEstablished,
  groupCallIceCandidateReceived,
  groupCallCandidateConsumed,
  groupCallPeerLeft,
  groupCallEnded,
  groupCallReset,
} = groupCallSlice.actions
export default groupCallSlice.reducer
