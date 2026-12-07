import { useCallback, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { WS_BASE_URL } from '../constants'
import { getAccessToken } from '../utils/tokenStorage'
import {
  messageDeletedFromWs,
  messageReceived,
  messageUpdatedFromWs,
  presenceReceived,
  reactionUpdatedFromWs,
  readReceiptReceived,
  typingReceived,
} from '../redux/slices/chatSlice'
import { setUserPresence } from '../redux/slices/authSlice'
import { notificationReceived } from '../redux/slices/notificationsSlice'
import { setSocketConnected } from '../redux/slices/uiSlice'
import {
  callAnswered,
  callEnded,
  callIceCandidateReceived,
  callIncoming,
  renegotiateAnswerReceived,
  renegotiateOfferReceived,
} from '../redux/slices/callSlice'
import {
  groupCallAnswerReceived,
  groupCallIceCandidateReceived,
  groupCallIncoming,
  groupCallOfferReceived,
  groupCallPeerJoined,
  groupCallPeerLeft,
  groupCallRosterReceived,
} from '../redux/slices/groupCallSlice'

// Pairwise call ids for group-call mesh links look like "<groupCallId>__<id>-<id>";
// plain 1:1 call ids are bare UUIDs and never contain "__". Used to route shared
// message types (ICE candidates, reject/end, renegotiation) to the right slice.
const isMeshCallId = (callId) => typeof callId === 'string' && callId.includes('__')

const MAX_RECONNECT_DELAY_MS = 15000

/**
 * Owns the single per-user WebSocket connection: presence, typing, and real-time
 * message events. Reconnects automatically with exponential backoff while the
 * user remains authenticated.
 */
export function useChatSocket() {
  const dispatch = useDispatch()
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated)

  const wsRef = useRef(null)
  const reconnectTimeoutRef = useRef(null)
  const reconnectAttemptsRef = useRef(0)
  const shouldReconnectRef = useRef(true)

  const connect = useCallback(() => {
    const token = getAccessToken()
    if (!token) return

    const ws = new WebSocket(`${WS_BASE_URL}/chat/?token=${token}`)
    wsRef.current = ws

    ws.onopen = () => {
      reconnectAttemptsRef.current = 0
      dispatch(setSocketConnected(true))
    }

    ws.onmessage = (event) => {
      // React StrictMode's dev-only double-invoke of this effect can leave a stale
      // socket from the throwaway pass briefly alive alongside the real one; a
      // trailing message delivered on it would otherwise be dispatched twice (as two
      // distinct objects, defeating reference-based dedup downstream).
      if (wsRef.current !== ws) return
      const data = JSON.parse(event.data)
      switch (data.type) {
        case 'chat_message':
          dispatch(messageReceived(data.message))
          break
        case 'message_edited':
          dispatch(messageUpdatedFromWs(data.message))
          break
        case 'message_deleted':
          dispatch(messageDeletedFromWs(data))
          break
        case 'message_reaction':
          dispatch(reactionUpdatedFromWs(data))
          break
        case 'message_read':
          dispatch(readReceiptReceived(data))
          break
        case 'typing':
          dispatch(typingReceived(data))
          break
        case 'presence':
          dispatch(presenceReceived(data))
          dispatch(setUserPresence({ userId: data.user_id, isOnline: data.is_online }))
          break
        case 'notification':
          dispatch(notificationReceived(data.notification))
          break
        case 'call_incoming':
          if (data.group_call_id) {
            dispatch(
              groupCallIncoming({
                callId: data.call_id,
                groupCallId: data.group_call_id,
                groupId: data.group_id,
                groupName: data.group_name,
                callType: data.call_type,
                peer: data.from_user,
              })
            )
          } else {
            dispatch(
              callIncoming({ callId: data.call_id, callType: data.call_type, offer: data.offer, peer: data.from_user })
            )
          }
          break
        case 'call_answered':
          dispatch(callAnswered({ callId: data.call_id, answer: data.answer }))
          break
        case 'call_ice_candidate':
          if (isMeshCallId(data.call_id)) {
            dispatch(
              groupCallIceCandidateReceived({
                callId: data.call_id,
                candidate: data.candidate,
                fromUserId: data.from_user_id,
              })
            )
          } else {
            dispatch(callIceCandidateReceived({ callId: data.call_id, candidate: data.candidate }))
          }
          break
        case 'call_rejected':
          if (isMeshCallId(data.call_id)) {
            dispatch(groupCallPeerLeft({ fromUserId: data.from_user_id, reason: 'declined' }))
          } else {
            dispatch(callEnded({ reason: 'rejected' }))
          }
          break
        case 'call_ended':
          if (isMeshCallId(data.call_id)) {
            dispatch(groupCallPeerLeft({ fromUserId: data.from_user_id, reason: 'left' }))
          } else {
            dispatch(callEnded({ reason: 'ended' }))
          }
          break
        case 'call_unavailable':
          if (isMeshCallId(data.call_id)) {
            dispatch(groupCallPeerLeft({ fromUserId: null, reason: 'unavailable' }))
          } else {
            dispatch(callEnded({ reason: 'unavailable' }))
          }
          break
        case 'call_renegotiate_offer':
          dispatch(renegotiateOfferReceived({ callId: data.call_id, offer: data.offer }))
          break
        case 'call_renegotiate_answer':
          dispatch(renegotiateAnswerReceived({ callId: data.call_id, answer: data.answer }))
          break
        case 'group_call_roster':
          dispatch(groupCallRosterReceived({ groupCallId: data.group_call_id, participants: data.participants }))
          break
        case 'group_call_peer_joined':
          dispatch(groupCallPeerJoined({ groupCallId: data.group_call_id, peer: data.peer }))
          break
        case 'group_call_offer':
          dispatch(
            groupCallOfferReceived({
              groupCallId: data.group_call_id,
              callId: data.call_id,
              offer: data.offer,
              fromUser: data.from_user,
            })
          )
          break
        case 'group_call_answer':
          dispatch(
            groupCallAnswerReceived({
              groupCallId: data.group_call_id,
              callId: data.call_id,
              answer: data.answer,
              fromUserId: data.from_user_id,
            })
          )
          break
        default:
          break
      }
    }

    ws.onclose = () => {
      dispatch(setSocketConnected(false))
      wsRef.current = null
      if (shouldReconnectRef.current) {
        const delay = Math.min(1000 * 2 ** reconnectAttemptsRef.current, MAX_RECONNECT_DELAY_MS)
        reconnectAttemptsRef.current += 1
        reconnectTimeoutRef.current = setTimeout(connect, delay)
      }
    }

    ws.onerror = () => ws.close()
  }, [dispatch])

  useEffect(() => {
    if (!isAuthenticated) return undefined

    shouldReconnectRef.current = true
    connect()

    return () => {
      shouldReconnectRef.current = false
      clearTimeout(reconnectTimeoutRef.current)
      wsRef.current?.close()
    }
  }, [isAuthenticated, connect])

  const send = useCallback((payload) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload))
    }
  }, [])

  const joinConversation = useCallback(
    (conversationId) => send({ type: 'join_conversation', conversation_id: conversationId }),
    [send]
  )
  const leaveConversation = useCallback(
    (conversationId) => send({ type: 'leave_conversation', conversation_id: conversationId }),
    [send]
  )
  const sendTyping = useCallback(
    (conversationId, isTyping) => send({ type: 'typing', conversation_id: conversationId, is_typing: isTyping }),
    [send]
  )

  const sendCallInvite = useCallback(
    (targetUserId, callId, callType, offer) =>
      send({ type: 'call_invite', target_user_id: targetUserId, call_id: callId, call_type: callType, offer }),
    [send]
  )
  const sendCallAnswer = useCallback(
    (targetUserId, callId, answer) => send({ type: 'call_answer', target_user_id: targetUserId, call_id: callId, answer }),
    [send]
  )
  const sendCallIceCandidate = useCallback(
    (targetUserId, callId, candidate) =>
      send({ type: 'call_ice_candidate', target_user_id: targetUserId, call_id: callId, candidate }),
    [send]
  )
  const sendCallReject = useCallback(
    (targetUserId, callId) => send({ type: 'call_reject', target_user_id: targetUserId, call_id: callId }),
    [send]
  )
  const sendCallEnd = useCallback(
    (targetUserId, callId) => send({ type: 'call_end', target_user_id: targetUserId, call_id: callId }),
    [send]
  )
  const sendRenegotiateOffer = useCallback(
    (targetUserId, callId, offer) =>
      send({ type: 'call_renegotiate_offer', target_user_id: targetUserId, call_id: callId, offer }),
    [send]
  )
  const sendRenegotiateAnswer = useCallback(
    (targetUserId, callId, answer) =>
      send({ type: 'call_renegotiate_answer', target_user_id: targetUserId, call_id: callId, answer }),
    [send]
  )

  const sendGroupCallInvite = useCallback(
    (groupId, groupCallId, callType) =>
      send({ type: 'group_call_invite', group_id: groupId, call_id: groupCallId, call_type: callType }),
    [send]
  )
  const sendCallJoin = useCallback(
    (groupCallId) => send({ type: 'call_join', group_call_id: groupCallId }),
    [send]
  )
  const sendCallLeave = useCallback(
    (groupCallId) => send({ type: 'call_leave', group_call_id: groupCallId }),
    [send]
  )
  const sendMeshOffer = useCallback(
    (targetUserId, groupCallId, callId, offer) =>
      send({ type: 'mesh_offer', target_user_id: targetUserId, group_call_id: groupCallId, call_id: callId, offer }),
    [send]
  )
  const sendMeshAnswer = useCallback(
    (targetUserId, groupCallId, callId, answer) =>
      send({ type: 'mesh_answer', target_user_id: targetUserId, group_call_id: groupCallId, call_id: callId, answer }),
    [send]
  )

  return {
    joinConversation,
    leaveConversation,
    sendTyping,
    sendCallInvite,
    sendCallAnswer,
    sendCallIceCandidate,
    sendCallReject,
    sendCallEnd,
    sendRenegotiateOffer,
    sendRenegotiateAnswer,
    sendGroupCallInvite,
    sendCallJoin,
    sendCallLeave,
    sendMeshOffer,
    sendMeshAnswer,
  }
}
