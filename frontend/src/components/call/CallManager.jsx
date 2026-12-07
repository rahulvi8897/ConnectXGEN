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
import {
  callCandidateConsumed,
  callConnected,
  callEnded,
  renegotiateAnswerConsumed,
  renegotiateOfferConsumed,
} from '../../redux/slices/callSlice'
import { fetchCallLogs } from '../../redux/slices/callLogSlice'

const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }]
const RING_TIMEOUT_MS = 45000

const ENDED_MESSAGES = {
  rejected: 'Call declined',
  ended: 'Call ended',
  unavailable: 'That user is offline right now',
  timeout: 'No answer',
  error: 'Could not access camera/microphone',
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
    case 'OverconstrainedError':
      return 'No camera/mic satisfies the requested constraints.'
    default:
      return `Could not access camera/microphone${err?.message ? `: ${err.message}` : '.'}`
  }
}

function describeCameraIssue(err) {
  switch (err?.name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return 'camera access is blocked for this site'
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'no camera was found on this device'
    case 'NotReadableError':
    case 'TrackStartError':
      return 'the camera is already in use by another app/tab'
    case 'OverconstrainedError':
      return 'no camera satisfies the requested constraints'
    default:
      return err?.message || 'an unknown error'
  }
}

function formatElapsed(seconds) {
  const m = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0')
  const s = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0')
  return `${m}:${s}`
}

export default function CallManager() {
  const dispatch = useDispatch()
  const call = useSelector((state) => state.call)
  const {
    sendCallInvite,
    sendCallAnswer,
    sendCallIceCandidate,
    sendCallReject,
    sendCallEnd,
    sendRenegotiateOffer,
    sendRenegotiateAnswer,
  } = useChatSocketContext()

  const pcRef = useRef(null)
  const localStreamRef = useRef(null)
  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const ringTimeoutRef = useRef(null)
  const toneIntervalRef = useRef(null)
  const audioCtxRef = useRef(null)
  const startedCallIdRef = useRef(null)
  const answeredCallIdRef = useRef(null)
  const flushingRef = useRef(false)
  const toastedEndRef = useRef(false)
  const handledRenegotiateOfferRef = useRef(null)
  const handledRenegotiateAnswerRef = useRef(null)
  const renegotiatingRef = useRef(false)
  const screenStreamRef = useRef(null)
  const cameraTrackRef = useRef(null) // original camera track, saved while screen-sharing on a video call
  const callRef = useRef(call)
  callRef.current = call

  const [muted, setMuted] = useState(false)
  const [cameraOff, setCameraOff] = useState(false)
  const [cameraUnavailable, setCameraUnavailable] = useState(false)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const [remoteVideoActive, setRemoteVideoActive] = useState(false)
  const [elapsed, setElapsed] = useState(0)

  const cleanupMedia = useCallback(() => {
    clearTimeout(ringTimeoutRef.current)
    pcRef.current?.close()
    pcRef.current = null
    localStreamRef.current?.getTracks().forEach((t) => t.stop())
    localStreamRef.current = null
    screenStreamRef.current?.getTracks().forEach((t) => t.stop())
    screenStreamRef.current = null
    cameraTrackRef.current = null
    if (localVideoRef.current) localVideoRef.current.srcObject = null
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null
    setMuted(false)
    setCameraOff(false)
    setCameraUnavailable(false)
    setIsScreenSharing(false)
    setRemoteVideoActive(false)
    setElapsed(0)
  }, [])

  const flushCandidates = useCallback(async () => {
    const pc = pcRef.current
    if (!pc || !pc.remoteDescription) return
    if (flushingRef.current) return
    const pending = callRef.current.remoteCandidates
    if (pending.length === 0) return
    flushingRef.current = true
    try {
      for (const candidate of pending) {
        try {
          await pc.addIceCandidate(candidate)
        } catch {
          // ignore malformed/duplicate candidates
        }
      }
      dispatch(callCandidateConsumed(pending.length))
    } finally {
      flushingRef.current = false
    }
  }, [dispatch])

  const createPeerConnection = useCallback(
    (targetUserId, callId) => {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })
      pc.onicecandidate = (e) => {
        if (e.candidate) sendCallIceCandidate(targetUserId, callId, e.candidate.toJSON())
      }
      pc.ontrack = (e) => {
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = e.streams[0]
        if (e.track.kind === 'video') {
          setRemoteVideoActive(true)
          e.track.onended = () => setRemoteVideoActive(false)
        }
      }
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') dispatch(callConnected())
      }
      return pc
    },
    [dispatch, sendCallIceCandidate]
  )

  // Mid-call renegotiation: needed when a track kind is added/removed after the
  // initial offer/answer (e.g. starting screen share during an audio-only call).
  // Not needed for RTCRtpSender.replaceTrack() on an existing track — that's a
  // silent swap with no SDP change.
  // Mutex-guarded: if a second renegotiation is triggered (e.g. rapid start/stop of
  // screen share) before the first offer's answer has come back, firing a second
  // createOffer/setLocalDescription mid-flight collides with the first once it lands,
  // failing with "Called in wrong state: stable". The guard releases once the
  // answer for the in-flight offer is applied (see the renegotiateAnswer effect).
  const renegotiate = useCallback(async () => {
    const pc = pcRef.current
    if (!pc || !call.peer) return
    if (renegotiatingRef.current) return
    renegotiatingRef.current = true
    try {
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)
      sendRenegotiateOffer(call.peer.id, call.callId, { sdp: offer.sdp, type: offer.type })
    } catch (err) {
      renegotiatingRef.current = false
      throw err
    }
  }, [call, sendRenegotiateOffer])

  // For video calls, fall back to audio-only if the camera specifically can't be
  // opened (no device, already in use, permission denied) rather than failing the
  // whole call — most "camera not accessible" cases still have a working mic.
  const getMedia = useCallback(async (callType) => {
    if (callType !== 'video') {
      return { stream: await navigator.mediaDevices.getUserMedia({ audio: true, video: false }), downgraded: false }
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true })
      return { stream, downgraded: false }
    } catch (err) {
      console.error('Camera getUserMedia failed:', err?.name, err?.message, err)
      if (!['NotFoundError', 'NotReadableError', 'OverconstrainedError', 'NotAllowedError'].includes(err?.name)) {
        throw err
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      return { stream, downgraded: true, cameraError: err }
    }
  }, [])

  // Outgoing call: create offer once.
  // Guarded with a ref (not just a `cancelled` closure flag) because React StrictMode's
  // dev-only double-invoke runs this effect twice synchronously before either call's
  // getUserMedia() resolves — without the guard both invocations race for the same
  // camera/mic and only one wins, tearing down the other's otherwise-successful call.
  useEffect(() => {
    if (call.status !== 'outgoing' || !call.isCaller) return
    if (startedCallIdRef.current === call.callId) return
    startedCallIdRef.current = call.callId
    ;(async () => {
      try {
        const { stream, downgraded, cameraError } = await getMedia(call.callType)
        localStreamRef.current = stream
        if (localVideoRef.current) localVideoRef.current.srcObject = stream
        if (downgraded) {
          setCameraUnavailable(true)
          toast.info(`Continuing as a voice call — ${describeCameraIssue(cameraError)}.`)
        }
        const pc = createPeerConnection(call.peer.id, call.callId)
        stream.getTracks().forEach((track) => pc.addTrack(track, stream))
        pcRef.current = pc
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        sendCallInvite(call.peer.id, call.callId, call.callType, { sdp: offer.sdp, type: offer.type })
        ringTimeoutRef.current = setTimeout(() => {
          if (callRef.current.status === 'outgoing') {
            sendCallEnd(callRef.current.peer.id, callRef.current.callId)
            dispatch(callEnded({ reason: 'timeout' }))
          }
        }, RING_TIMEOUT_MS)
      } catch (err) {
        toast.error(describeMediaError(err))
        dispatch(callEnded({ reason: 'error' }))
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [call.status, call.isCaller, call.callId])

  // Caller receives the answer. Same StrictMode double-invoke hazard as above, guarded
  // the same way so setRemoteDescription only ever runs once per call.
  useEffect(() => {
    if (!call.answer || !pcRef.current) return
    if (answeredCallIdRef.current === call.callId) return
    answeredCallIdRef.current = call.callId
    ;(async () => {
      try {
        await pcRef.current.setRemoteDescription(call.answer)
        clearTimeout(ringTimeoutRef.current)
        dispatch(callConnected())
        await flushCandidates()
      } catch {
        toast.error('Failed to establish the call.')
        dispatch(callEnded({ reason: 'error' }))
      }
    })()
  }, [call.answer, call.callId, dispatch, flushCandidates])

  // Flush any ICE candidates that arrive after (or before) remote description is set
  useEffect(() => {
    flushCandidates()
  }, [call.remoteCandidates.length, flushCandidates])

  // Peer started/stopped screen-sharing on what was an audio-only call and had to add
  // or remove a video track, which requires a fresh offer/answer round. Guarded by
  // reference (not just presence) for the same StrictMode double-invoke reason as
  // the initial offer/answer effects above — otherwise a second fire re-applies the
  // same offer/answer after the connection has already returned to 'stable'.
  useEffect(() => {
    if (!call.renegotiateOffer || !pcRef.current) return
    if (handledRenegotiateOfferRef.current === call.renegotiateOffer) return
    handledRenegotiateOfferRef.current = call.renegotiateOffer
    ;(async () => {
      try {
        await pcRef.current.setRemoteDescription(call.renegotiateOffer)
        const answer = await pcRef.current.createAnswer()
        await pcRef.current.setLocalDescription(answer)
        sendRenegotiateAnswer(call.peer.id, call.callId, { sdp: answer.sdp, type: answer.type })
      } catch (err) {
        console.error('Renegotiation (offer) failed:', err)
      }
      dispatch(renegotiateOfferConsumed())
    })()
  }, [call.renegotiateOffer, call.peer, call.callId, dispatch, sendRenegotiateAnswer])

  useEffect(() => {
    if (!call.renegotiateAnswer || !pcRef.current) return
    if (handledRenegotiateAnswerRef.current === call.renegotiateAnswer) return
    handledRenegotiateAnswerRef.current = call.renegotiateAnswer
    ;(async () => {
      try {
        await pcRef.current.setRemoteDescription(call.renegotiateAnswer)
      } catch (err) {
        console.error('Renegotiation (answer) failed:', err)
      }
      renegotiatingRef.current = false
      dispatch(renegotiateAnswerConsumed())
    })()
  }, [call.renegotiateAnswer, dispatch])

  // Reset local UI state whenever a call ends
  useEffect(() => {
    if (call.status === 'idle') {
      cleanupMedia()
      startedCallIdRef.current = null
      answeredCallIdRef.current = null
      handledRenegotiateOfferRef.current = null
      handledRenegotiateAnswerRef.current = null
      renegotiatingRef.current = false
      if (!toastedEndRef.current && call.endedReason) {
        toastedEndRef.current = true
        if (ENDED_MESSAGES[call.endedReason]) toast.info(ENDED_MESSAGES[call.endedReason])
        // Small delay so the server has finished persisting the final call status/duration.
        setTimeout(() => dispatch(fetchCallLogs()), 500)
      }
    } else {
      toastedEndRef.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [call.status, call.endedReason])

  // Elapsed call timer
  useEffect(() => {
    if (call.status !== 'connected') return undefined
    const interval = setInterval(() => setElapsed((s) => s + 1), 1000)
    return () => clearInterval(interval)
  }, [call.status])

  // Simple ring / ringback tone
  useEffect(() => {
    const shouldRing = call.status === 'incoming' || call.status === 'outgoing'
    if (!shouldRing) {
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
      osc.frequency.value = call.status === 'incoming' ? 880 : 440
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
  }, [call.status])

  const acceptCall = useCallback(async () => {
    try {
      const { stream, downgraded, cameraError } = await getMedia(call.callType)
      localStreamRef.current = stream
      if (localVideoRef.current) localVideoRef.current.srcObject = stream
      if (downgraded) {
        setCameraUnavailable(true)
        toast.info(`Continuing as a voice call — ${describeCameraIssue(cameraError)}.`)
      }
      const pc = createPeerConnection(call.peer.id, call.callId)
      stream.getTracks().forEach((track) => pc.addTrack(track, stream))
      pcRef.current = pc
      await pc.setRemoteDescription(call.offer)
      await flushCandidates()
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      sendCallAnswer(call.peer.id, call.callId, { sdp: answer.sdp, type: answer.type })
      dispatch(callConnected())
    } catch (err) {
      toast.error(describeMediaError(err))
      sendCallReject(call.peer.id, call.callId)
      dispatch(callEnded({ reason: 'error' }))
    }
  }, [call, createPeerConnection, flushCandidates, getMedia, sendCallAnswer, sendCallReject, dispatch])

  const rejectCall = useCallback(() => {
    sendCallReject(call.peer.id, call.callId)
    dispatch(callEnded({ reason: 'local' }))
  }, [call, sendCallReject, dispatch])

  const endCall = useCallback(() => {
    if (call.peer) sendCallEnd(call.peer.id, call.callId)
    dispatch(callEnded({ reason: 'local' }))
  }, [call, sendCallEnd, dispatch])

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

  const startScreenShare = useCallback(async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      toast.error('Screen sharing is not supported in this browser.')
      return
    }
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true })
      const screenTrack = screenStream.getVideoTracks()[0]
      screenStreamRef.current = screenStream

      const pc = pcRef.current
      const videoSender = pc?.getSenders().find((s) => s.track && s.track.kind === 'video')
      if (videoSender) {
        cameraTrackRef.current = videoSender.track
        await videoSender.replaceTrack(screenTrack)
      } else if (pc) {
        pc.addTrack(screenTrack, screenStream)
        await renegotiate()
      }
      // Stop sharing if the user uses the browser/OS's native "Stop sharing" control.
      screenTrack.onended = () => stopScreenShareRef.current()
      if (localVideoRef.current) localVideoRef.current.srcObject = screenStream
      setIsScreenSharing(true)
    } catch (err) {
      if (err?.name !== 'NotAllowedError') toast.error('Could not start screen sharing.')
    }
  }, [renegotiate])

  const stopScreenShare = useCallback(async () => {
    screenStreamRef.current?.getTracks().forEach((t) => t.stop())
    screenStreamRef.current = null

    const pc = pcRef.current
    const videoSender = pc?.getSenders().find((s) => s.track && s.track.kind === 'video')
    if (cameraTrackRef.current) {
      await videoSender?.replaceTrack(cameraTrackRef.current)
      cameraTrackRef.current = null
      if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current
    } else if (videoSender && pc) {
      pc.removeTrack(videoSender)
      if (localVideoRef.current) localVideoRef.current.srcObject = null
      await renegotiate()
    }
    setIsScreenSharing(false)
  }, [renegotiate])

  const stopScreenShareRef = useRef(stopScreenShare)
  stopScreenShareRef.current = stopScreenShare

  if (call.status === 'idle') return null

  const isVideo = call.callType === 'video'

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
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <video
        ref={remoteVideoRef}
        autoPlay
        playsInline
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: call.status === 'connected' && (isVideo || remoteVideoActive) ? 'block' : 'none',
          background: '#000',
        }}
      />
      {(isVideo || isScreenSharing) && !cameraUnavailable && (
        <Box
          component="video"
          ref={localVideoRef}
          autoPlay
          playsInline
          muted
          sx={{
            position: 'absolute',
            bottom: 110,
            right: 24,
            width: 140,
            height: 190,
            borderRadius: 2,
            objectFit: 'cover',
            border: '2px solid rgba(255,255,255,0.3)',
            display: call.status === 'connected' || call.status === 'outgoing' ? 'block' : 'none',
            transform: isScreenSharing ? 'none' : 'scaleX(-1)',
          }}
        />
      )}

      {call.status !== 'connected' || !(isVideo || remoteVideoActive) ? (
        <Box sx={{ textAlign: 'center', zIndex: 1 }}>
          <UserAvatar src={call.peer?.avatar} name={call.peer?.username} size={120} />
          <Typography variant="h5" fontWeight={700} sx={{ mt: 2 }}>
            {call.peer?.username}
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.7, mt: 0.5 }}>
            {call.status === 'outgoing' && `Calling${isVideo ? ' · video' : ''}…`}
            {call.status === 'incoming' && `Incoming ${isVideo ? 'video ' : ''}call…`}
            {call.status === 'connected' && formatElapsed(elapsed)}
          </Typography>
        </Box>
      ) : (
        <Box sx={{ position: 'absolute', top: 24, left: 24, zIndex: 1 }}>
          <Typography variant="subtitle1" fontWeight={700}>
            {call.peer?.username}
          </Typography>
          <Typography variant="caption" sx={{ opacity: 0.8 }}>
            {formatElapsed(elapsed)}
          </Typography>
        </Box>
      )}

      <Box sx={{ position: 'absolute', bottom: 40, display: 'flex', gap: 3, zIndex: 1 }}>
        {call.status === 'incoming' ? (
          <>
            <IconButton
              aria-label="Decline call"
              onClick={rejectCall}
              sx={{ bgcolor: 'error.main', color: '#fff', width: 60, height: 60, '&:hover': { bgcolor: 'error.dark' } }}
            >
              <CallEndIcon />
            </IconButton>
            <IconButton
              aria-label="Accept call"
              onClick={acceptCall}
              sx={{ bgcolor: 'success.main', color: '#fff', width: 60, height: 60, '&:hover': { bgcolor: 'success.dark' } }}
            >
              <CallIcon />
            </IconButton>
          </>
        ) : (
          <>
            {call.status === 'connected' && (
              <IconButton
                aria-label={muted ? 'Unmute' : 'Mute'}
                onClick={toggleMute}
                sx={{ bgcolor: muted ? '#fff' : 'rgba(255,255,255,0.15)', color: muted ? '#000' : '#fff', width: 52, height: 52 }}
              >
                {muted ? <MicOffIcon /> : <MicIcon />}
              </IconButton>
            )}
            {call.status === 'connected' && isVideo && !cameraUnavailable && (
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
            {call.status === 'connected' && (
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
            )}
            <IconButton
              aria-label="End call"
              onClick={endCall}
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
