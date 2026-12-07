import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  status: 'idle', // idle | outgoing | incoming | connected
  callId: null,
  callType: 'audio', // audio | video
  isCaller: false,
  peer: null, // { id, username, avatar }
  offer: null,
  answer: null,
  remoteCandidates: [],
  endedReason: null, // rejected | ended | unavailable | timeout | local | error
  renegotiateOffer: null, // incoming mid-call offer (e.g. peer started screen share on an audio call)
  renegotiateAnswer: null, // reply to an offer we sent
}

const callSlice = createSlice({
  name: 'call',
  initialState,
  reducers: {
    callStarted(state, action) {
      const { callId, callType, peer } = action.payload
      Object.assign(state, initialState)
      state.status = 'outgoing'
      state.callId = callId
      state.callType = callType
      state.peer = peer
      state.isCaller = true
      state.remoteCandidates = []
    },
    callIncoming(state, action) {
      const { callId, callType, offer, peer } = action.payload
      Object.assign(state, initialState)
      state.status = 'incoming'
      state.callId = callId
      state.callType = callType
      state.offer = offer
      state.peer = peer
      state.isCaller = false
      state.remoteCandidates = []
    },
    callAnswered(state, action) {
      if (action.payload.callId !== state.callId) return
      state.answer = action.payload.answer
    },
    callConnected(state) {
      state.status = 'connected'
    },
    callIceCandidateReceived(state, action) {
      if (action.payload.callId !== state.callId) return
      state.remoteCandidates.push(action.payload.candidate)
    },
    callCandidateConsumed(state, action) {
      state.remoteCandidates.splice(0, action.payload)
    },
    renegotiateOfferReceived(state, action) {
      if (action.payload.callId !== state.callId) return
      state.renegotiateOffer = action.payload.offer
    },
    renegotiateOfferConsumed(state) {
      state.renegotiateOffer = null
    },
    renegotiateAnswerReceived(state, action) {
      if (action.payload.callId !== state.callId) return
      state.renegotiateAnswer = action.payload.answer
    },
    renegotiateAnswerConsumed(state) {
      state.renegotiateAnswer = null
    },
    callEnded(state, action) {
      Object.assign(state, initialState)
      state.endedReason = action.payload?.reason ?? null
    },
    callReset() {
      return initialState
    },
  },
})

export const {
  callStarted,
  callIncoming,
  callAnswered,
  callConnected,
  callIceCandidateReceived,
  callCandidateConsumed,
  renegotiateOfferReceived,
  renegotiateOfferConsumed,
  renegotiateAnswerReceived,
  renegotiateAnswerConsumed,
  callEnded,
  callReset,
} = callSlice.actions
export default callSlice.reducer
