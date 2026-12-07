import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import CallEndIcon from '@mui/icons-material/CallEnd'
import CallIcon from '@mui/icons-material/Call'
import MicIcon from '@mui/icons-material/Mic'
import MicOffIcon from '@mui/icons-material/MicOff'
import VideocamIcon from '@mui/icons-material/Videocam'
import VideocamOffIcon from '@mui/icons-material/VideocamOff'
import ScreenShareIcon from '@mui/icons-material/ScreenShareOutlined'
import StopScreenShareIcon from '@mui/icons-material/StopScreenShareOutlined'
import UserAvatar from '../common/UserAvatar'
import { useChatSocketContext } from '../../contexts/ChatSocketContext'
import { fetchCallLogs } from '../../redux/slices/callLogSlice'
import {
  groupCallAccepted,
  groupCallCandidateConsumed,
  groupCallConnectionEstablished,
  groupCallEnded,
  groupCallOutgoingCallIdAssigned,
  groupCallPendingOfferSent,
} from '../../redux/slices/groupCallSlice'

const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }]

const ENDED_MESSAGES = {
  ended: 'Group call ended',
  timeout: 'No answer',
  error: 'Could not access camera/microphone',
}

function pairwiseCallId(groupCallId, userIdA, userIdB) {
  const pair = [userIdA, userIdB].sort((a, b) => a - b).join('-')
  return `${groupCallId}__${pair}`
}

function describeMediaError(err) {
  if (!window.isSecureContext) {
    return 'Camera/mic access requires HTTPS (or localhost). This page is loaded over an insecure connection.'
  }
  switch (err?.name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return 'Camera/mic access was blocked. Allow it in your browser’s site settings and try again.'
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'No camera or microphone was found on this device.'
    case 'NotReadableError':
    case 'TrackStartError':
      return 'Your camera/mic is already in use by another app or tab.'
    default:
      return `Could not access camera/microphone${err?.message ? `: ${err.message}` : '.'}`
  }
}

function describeCameraIssue(err) {
  switch (err?.name) {
    case 'NotAllowedError':
      return 'camera access is blocked for this site'
    case 'NotFoundError':
      return 'no camera was found on this device'
    case 'NotReadableError':
      return 'the camera is already in use by another app/tab'
    default:
      return err?.message || 'an unknown error'
  }
}

function formatElapsed(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0')
  const s = Math.floor(seconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

export default function GroupCallManager() {
  const dispatch = useDispatch()
  const groupCall = useSelector((state) => state.groupCall)
  const currentUser = useSelector((state) => state.auth.user)
  const {
    sendCallReject,
    sendCallEnd,
    sendCallIceCandidate,
    sendGroupCallInvite,
    sendCallJoin,
    sendCallLeave,
    sendMeshOffer,
    sendMeshAnswer,
  } = useChatSocketContext()

  const pcsRef = useRef(new Map()) // userId -> RTCPeerConnection
  const remoteVideoElsRef = useRef({}) // userId -> <video> element
  const localVideoRef = useRef(null)
  const localStreamRef = useRef(null)
  const screenStreamRef = useRef(null)
  const cameraTrackRef = useRef(null)
  const joinedRef = useRef(null)
  const flushingRef = useRef(new Set())
  const answeredPeersRef = useRef(new Set())
  const toastedEndRef = useRef(false)
  const toneIntervalRef = useRef(null)
  const audioCtxRef = useRef(null)
  const groupCallRef = useRef(groupCall)
  groupCallRef.current = groupCall

  const [muted, setMuted] = useState(false)
  const [cameraOff, setCameraOff] = useState(false)
  const [cameraUnavailable, setCameraUnavailable] = useState(false)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const [elapsed, setElapsed] = useState(0)

  const getMedia = useCallback(async (callType) => {
    if (callType !== 'video') {
      return { stream: await navigator.mediaDevices.getUserMedia({ audio: true, video: false }), downgraded: false }
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true })
      return { stream, downgraded: false }
    } catch (err) {
      if (!['NotFoundError', 'NotReadableError', 'OverconstrainedError', 'NotAllowedError'].includes(err?.name)) {
        throw err
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      return { stream, downgraded: true, cameraError: err }
    }
  }, [])

  const flushCandidatesFor = useCallback(
    (peerId) => {
      const pc = pcsRef.current.get(peerId)
      const p = groupCallRef.current.participants[peerId]
      if (!pc || !pc.remoteDescription || !p || p.remoteCandidates.length === 0) return
      if (flushingRef.current.has(peerId)) return
      flushingRef.current.add(peerId)
      ;(async () => {
        const pending = p.remoteCandidates
        for (const candidate of pending) {
          try {
            await pc.addIceCandidate(candidate)
          } catch {
            // ignore malformed/duplicate candidates
          }
        }
        dispatch(groupCallCandidateConsumed({ userId: peerId, count: pending.length }))
        flushingRef.current.delete(peerId)
      })()
    },
    [dispatch]
  )

  const createPeerConnectionFor = useCallback(
    (peerId, callId) => {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })
      pc.onicecandidate = (e) => {
        if (e.candidate) sendCallIceCandidate(peerId, callId, e.candidate.toJSON())
      }
      pc.ontrack = (e) => {
        const el = remoteVideoElsRef.current[peerId]
        if (el) el.srcObject = e.streams[0]
      }
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') dispatch(groupCallConnectionEstablished({ userId: peerId }))
      }
      localStreamRef.current?.getTracks().forEach((track) => pc.addTrack(track, localStreamRef.current))
      pcsRef.current.set(peerId, pc)
      return pc
    },
    [dispatch, sendCallIceCandidate]
  )

  // Acquire media and join the call room once we're in (initiator immediately;
  // callee once they accept). Guarded so it only runs once per groupCallId.
  useEffect(() => {
    if (groupCall.status !== 'connected') return
    if (joinedRef.current === groupCall.groupCallId) return
    joinedRef.current = groupCall.groupCallId
    ;(async () => {
      try {
        const { stream, downgraded, cameraError } = await getMedia(groupCall.callType)
        localStreamRef.current = stream
        if (localVideoRef.current) localVideoRef.current.srcObject = stream
        if (downgraded) {
          setCameraUnavailable(true)
          toast.info(`Continuing as a voice call — ${describeCameraIssue(cameraError)}.`)
        }
        if (groupCallRef.current.isInitiator) {
          sendGroupCallInvite(groupCallRef.current.groupId, groupCall.groupCallId, groupCall.callType)
        }
        sendCallJoin(groupCall.groupCallId)
      } catch (err) {
        toast.error(describeMediaError(err))
        dispatch(groupCallEnded({ reason: 'error' }))
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupCall.status, groupCall.groupCallId])

  // I just joined: send a mesh offer to everyone who was already in the room.
  useEffect(() => {
    if (!localStreamRef.current || !currentUser) return
    groupCall.pendingOutgoingOfferUserIds.forEach((peerId) => {
      if (pcsRef.current.has(peerId)) return
      const callId = pairwiseCallId(groupCall.groupCallId, currentUser.id, peerId)
      const pc = createPeerConnectionFor(peerId, callId)
      dispatch(groupCallOutgoingCallIdAssigned({ userId: peerId, callId }))
      ;(async () => {
        try {
          const offer = await pc.createOffer()
          await pc.setLocalDescription(offer)
          sendMeshOffer(peerId, groupCall.groupCallId, callId, { sdp: offer.sdp, type: offer.type })
        } catch (err) {
          console.error('Group call: failed to offer to peer', peerId, err)
        }
        dispatch(groupCallPendingOfferSent(peerId))
      })()
    })
  }, [groupCall.pendingOutgoingOfferUserIds, groupCall.groupCallId, currentUser, createPeerConnectionFor, dispatch, sendMeshOffer])

  // Someone (a later joiner) sent us an offer: answer it.
  useEffect(() => {
    if (!localStreamRef.current) return
    Object.values(groupCall.participants).forEach((p) => {
      if (!p.offer || pcsRef.current.has(p.id)) return
      const pc = createPeerConnectionFor(p.id, p.callId)
      ;(async () => {
        try {
          await pc.setRemoteDescription(p.offer)
          const answer = await pc.createAnswer()
          await pc.setLocalDescription(answer)
          sendMeshAnswer(p.id, groupCall.groupCallId, p.callId, { sdp: answer.sdp, type: answer.type })
          flushCandidatesFor(p.id)
        } catch (err) {
          console.error('Group call: failed to answer peer', p.id, err)
        }
      })()
    })
  }, [groupCall.participants, groupCall.groupCallId, createPeerConnectionFor, flushCandidatesFor, sendMeshAnswer])

  // Reply to our offer arrived. Guarded with a ref set *synchronously* before the
  // async setRemoteDescription call (not just a `pc.currentRemoteDescription` check)
  // because this effect re-fires on every participants-object change (e.g. new ICE
  // candidates trickling in) — without the ref, a second fire could call
  // setRemoteDescription again while the first call is still in flight, and the
  // second call then fails once the connection has already reached 'stable'.
  useEffect(() => {
    Object.values(groupCall.participants).forEach((p) => {
      const pc = pcsRef.current.get(p.id)
      if (!p.answer || !pc) return
      if (answeredPeersRef.current.has(p.id)) return
      answeredPeersRef.current.add(p.id)
      pc.setRemoteDescription(p.answer)
        .then(() => flushCandidatesFor(p.id))
        .catch((err) => console.error('Group call: failed to apply answer from', p.id, err))
    })
  }, [groupCall.participants, flushCandidatesFor])

  // Flush queued ICE candidates whenever new ones arrive (or remote description just got set above).
  useEffect(() => {
    Object.values(groupCall.participants).forEach((p) => flushCandidatesFor(p.id))
  }, [groupCall.participants, flushCandidatesFor])

  // Close/clean up peer connections for anyone who's no longer in the roster.
  useEffect(() => {
    const currentIds = new Set(Object.values(groupCall.participants).map((p) => p.id))
    for (const [peerId, pc] of pcsRef.current.entries()) {
      if (!currentIds.has(peerId)) {
        pc.close()
        pcsRef.current.delete(peerId)
        delete remoteVideoElsRef.current[peerId]
      }
    }
  }, [groupCall.participants])

  // Full teardown when the call room is left.
  useEffect(() => {
    if (groupCall.status === 'idle') {
      pcsRef.current.forEach((pc) => pc.close())
      pcsRef.current.clear()
      remoteVideoElsRef.current = {}
      answeredPeersRef.current.clear()
      localStreamRef.current?.getTracks().forEach((t) => t.stop())
      localStreamRef.current = null
      screenStreamRef.current?.getTracks().forEach((t) => t.stop())
      screenStreamRef.current = null
      cameraTrackRef.current = null
      joinedRef.current = null
      setMuted(false)
      setCameraOff(false)
      setCameraUnavailable(false)
      setIsScreenSharing(false)
      setElapsed(0)
      if (!toastedEndRef.current && groupCall.endedReason) {
        toastedEndRef.current = true
        if (ENDED_MESSAGES[groupCall.endedReason]) toast.info(ENDED_MESSAGES[groupCall.endedReason])
        setTimeout(() => dispatch(fetchCallLogs()), 500)
      }
    } else {
      toastedEndRef.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupCall.status, groupCall.endedReason])

  // Elapsed timer
  useEffect(() => {
    if (groupCall.status !== 'connected') return undefined
    const interval = setInterval(() => setElapsed((s) => s + 1), 1000)
    return () => clearInterval(interval)
  }, [groupCall.status])

  // Ring tone while an incoming group call is ringing
  useEffect(() => {
    if (groupCall.status !== 'ringing') {
      clearInterval(toneIntervalRef.current)
      return undefined
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return undefined
    audioCtxRef.current = new AudioContextClass()
    const beep = () => {
      const ctx = audioCtxRef.current
      if (!ctx) return
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = 880
      gain.gain.setValueAtTime(0.001, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.05)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.4)
    }
    beep()
    toneIntervalRef.current = setInterval(beep, 1600)
    return () => {
      clearInterval(toneIntervalRef.current)
      audioCtxRef.current?.close()
      audioCtxRef.current = null
    }
  }, [groupCall.status])

  const acceptGroupCall = useCallback(() => dispatch(groupCallAccepted()), [dispatch])

  const rejectGroupCall = useCallback(() => {
    if (groupCall.initiator) sendCallReject(groupCall.initiator.id, groupCall.callId)
    dispatch(groupCallEnded({ reason: 'local' }))
  }, [groupCall, sendCallReject, dispatch])

  const leaveGroupCall = useCallback(() => {
    pcsRef.current.forEach((_pc, peerId) => {
      const p = groupCallRef.current.participants[peerId]
      if (p?.callId) sendCallEnd(peerId, p.callId)
    })
    if (groupCallRef.current.groupCallId) sendCallLeave(groupCallRef.current.groupCallId)
    dispatch(groupCallEnded({ reason: 'local' }))
  }, [sendCallEnd, sendCallLeave, dispatch])

  const toggleMute = () => {
    const next = !muted
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !next
    })
    setMuted(next)
  }

  const toggleCamera = () => {
    const next = !cameraOff
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = !next
    })
    setCameraOff(next)
  }

  const stopScreenShareRef = useRef(null)

  const startScreenShare = useCallback(async () => {
    if (groupCall.callType !== 'video') {
      toast.info('Start a video call to share your screen in a group call.')
      return
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      toast.error('Screen sharing is not supported in this browser.')
      return
    }
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true })
      const screenTrack = screenStream.getVideoTracks()[0]
      screenStreamRef.current = screenStream
      cameraTrackRef.current = localStreamRef.current?.getVideoTracks()[0] || null
      pcsRef.current.forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'video')
        sender?.replaceTrack(screenTrack)
      })
      screenTrack.onended = () => stopScreenShareRef.current?.()
      if (localVideoRef.current) localVideoRef.current.srcObject = screenStream
      setIsScreenSharing(true)
    } catch (err) {
      if (err?.name !== 'NotAllowedError') toast.error('Could not start screen sharing.')
    }
  }, [groupCall.callType])

  const stopScreenShare = useCallback(() => {
    screenStreamRef.current?.getTracks().forEach((t) => t.stop())
    screenStreamRef.current = null
    if (cameraTrackRef.current) {
      pcsRef.current.forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'video')
        sender?.replaceTrack(cameraTrackRef.current)
      })
      if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current
    }
    setIsScreenSharing(false)
  }, [])
  stopScreenShareRef.current = stopScreenShare

  if (groupCall.status === 'idle') return null

  const isVideo = groupCall.callType === 'video'
  const participants = Object.values(groupCall.participants)

  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        bgcolor: '#0b141a',
        color: '#fff',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {groupCall.status === 'ringing' ? (
        <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <UserAvatar src={groupCall.initiator?.avatar} name={groupCall.initiator?.username} size={110} />
          <Typography variant="h5" fontWeight={700} sx={{ mt: 2 }}>
            {groupCall.groupName}
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.7, mt: 0.5 }}>
            {groupCall.initiator?.username} is starting a {isVideo ? 'video ' : ''}group call…
          </Typography>
        </Box>
      ) : (
        <>
          <Box sx={{ px: 3, py: 2 }}>
            <Typography variant="subtitle1" fontWeight={700}>
              {groupCall.groupName}
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.7 }}>
              {formatElapsed(elapsed)} · {participants.length + 1} in call
            </Typography>
          </Box>

          <Box
            sx={{
              flexGrow: 1,
              display: 'grid',
              gap: 1,
              p: 1,
              gridTemplateColumns: participants.length <= 1 ? '1fr' : 'repeat(2, 1fr)',
            }}
          >
            {participants.map((p) => (
              <Box
                key={p.id}
                sx={{
                  position: 'relative',
                  bgcolor: '#111b21',
                  borderRadius: 2,
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 160,
                }}
              >
                <Box
                  component="video"
                  ref={(el) => {
                    if (el) remoteVideoElsRef.current[p.id] = el
                  }}
                  autoPlay
                  playsInline
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: isVideo && p.connectionStatus === 'connected' ? 'block' : 'none',
                  }}
                />
                {!(isVideo && p.connectionStatus === 'connected') && (
                  <Box sx={{ textAlign: 'center', zIndex: 1 }}>
                    <UserAvatar src={p.avatar} name={p.username} size={72} />
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      {p.username}
                    </Typography>
                    <Typography variant="caption" sx={{ opacity: 0.6 }}>
                      {p.connectionStatus === 'connected' ? '' : 'Connecting…'}
                    </Typography>
                  </Box>
                )}
              </Box>
            ))}
          </Box>

          {(isVideo || isScreenSharing) && !cameraUnavailable && (
            <Box
              component="video"
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              sx={{
                position: 'absolute',
                bottom: 100,
                right: 16,
                width: 120,
                height: 160,
                borderRadius: 2,
                objectFit: 'cover',
                border: '2px solid rgba(255,255,255,0.3)',
                transform: isScreenSharing ? 'none' : 'scaleX(-1)',
                zIndex: 1,
              }}
            />
          )}
        </>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 3, py: 3 }}>
        {groupCall.status === 'ringing' ? (
          <>
            <IconButton
              aria-label="Decline group call"
              onClick={rejectGroupCall}
              sx={{ bgcolor: 'error.main', color: '#fff', width: 60, height: 60, '&:hover': { bgcolor: 'error.dark' } }}
            >
              <CallEndIcon />
            </IconButton>
            <IconButton
              aria-label="Accept group call"
              onClick={acceptGroupCall}
              sx={{ bgcolor: 'success.main', color: '#fff', width: 60, height: 60, '&:hover': { bgcolor: 'success.dark' } }}
            >
              <CallIcon />
            </IconButton>
          </>
        ) : (
          <>
            <IconButton
              aria-label={muted ? 'Unmute' : 'Mute'}
              onClick={toggleMute}
              sx={{ bgcolor: muted ? '#fff' : 'rgba(255,255,255,0.15)', color: muted ? '#000' : '#fff', width: 52, height: 52 }}
            >
              {muted ? <MicOffIcon /> : <MicIcon />}
            </IconButton>
            {isVideo && !cameraUnavailable && (
              <IconButton
                aria-label={cameraOff ? 'Turn camera on' : 'Turn camera off'}
                onClick={toggleCamera}
                sx={{
                  bgcolor: cameraOff ? '#fff' : 'rgba(255,255,255,0.15)',
                  color: cameraOff ? '#000' : '#fff',
                  width: 52,
                  height: 52,
                }}
              >
                {cameraOff ? <VideocamOffIcon /> : <VideocamIcon />}
              </IconButton>
            )}
            <IconButton
              aria-label={isScreenSharing ? 'Stop screen sharing' : 'Share screen'}
              onClick={isScreenSharing ? stopScreenShare : startScreenShare}
              sx={{
                bgcolor: isScreenSharing ? '#fff' : 'rgba(255,255,255,0.15)',
                color: isScreenSharing ? '#000' : '#fff',
                width: 52,
                height: 52,
              }}
            >
              {isScreenSharing ? <StopScreenShareIcon /> : <ScreenShareIcon />}
            </IconButton>
            <IconButton
              aria-label="Leave call"
              onClick={leaveGroupCall}
              sx={{ bgcolor: 'error.main', color: '#fff', width: 60, height: 60, '&:hover': { bgcolor: 'error.dark' } }}
            >
              <CallEndIcon />
            </IconButton>
          </>
        )}
      </Box>
    </Box>
  )
}
