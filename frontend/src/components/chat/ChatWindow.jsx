import { useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import InputBase from '@mui/material/InputBase'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Divider from '@mui/material/Divider'
import Chip from '@mui/material/Chip'
import SearchIcon from '@mui/icons-material/Search'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import VideocamOutlinedIcon from '@mui/icons-material/VideocamOutlined'
import CallOutlinedIcon from '@mui/icons-material/CallOutlined'
import VolumeOffOutlinedIcon from '@mui/icons-material/VolumeOffOutlined'
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined'
import PushPinOutlinedIcon from '@mui/icons-material/PushPinOutlined'
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined'
import UnarchiveOutlinedIcon from '@mui/icons-material/UnarchiveOutlined'
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined'
import DeleteSweepOutlinedIcon from '@mui/icons-material/DeleteSweepOutlined'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'
import UserAvatar from '../common/UserAvatar'
import LoadingSpinner from '../common/LoadingSpinner'
import MessageBubble from './MessageBubble'
import MessageInput from './MessageInput'
import DateSeparator from './DateSeparator'
import TypingIndicator from './TypingIndicator'
import ForwardDialog from './ForwardDialog'
import { useChatSocketContext } from '../../contexts/ChatSocketContext'
import {
  deleteMessageForEveryone,
  deleteMessageForMe,
  editMessage,
  fetchMessages,
  markConversationRead,
  reactToMessage,
  sendMessage,
  updateConversationPreferences,
} from '../../redux/slices/chatSlice'
import { messagesApi } from '../../api/messages'
import { chatApi } from '../../api/chat'
import { groupsApi } from '../../api/groups'
import { formatLastSeen } from '../../utils/formatters'
import { DISAPPEARING_OPTIONS } from '../../constants'
import { useStartCall } from '../../hooks/useStartCall'
import { useStartGroupCall } from '../../hooks/useStartGroupCall'

export default function ChatWindow({ conversation }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { joinConversation, leaveConversation, sendTyping } = useChatSocketContext()
  const startCall = useStartCall()
  const startGroupCall = useStartGroupCall()
  const { user: currentUser } = useSelector((state) => state.auth)
  const thread = useSelector((state) => state.chat.messagesByConversation[conversation.id])
  const typingUsers = useSelector((state) => state.chat.typingByConversation[conversation.id])
  const onlineUsers = useSelector((state) => state.chat.onlineUsers)

  const [replyingTo, setReplyingTo] = useState(null)
  const [menuAnchor, setMenuAnchor] = useState(null)
  const [disappearingAnchor, setDisappearingAnchor] = useState(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [forwardMessage, setForwardMessage] = useState(null)
  const typingTimeoutRef = useRef(null)
  const bottomRef = useRef(null)

  const messages = thread?.items || []
  const isGroup = conversation.conversation_type === 'group'

  useEffect(() => {
    dispatch(fetchMessages({ conversationId: conversation.id }))
    joinConversation(conversation.id)
    return () => leaveConversation(conversation.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation.id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    const last = messages[messages.length - 1]
    if (last && !last.is_view_once) {
      dispatch(markConversationRead({ conversationId: conversation.id, upToMessageId: last.id }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length])

  const handleTyping = (isTyping) => {
    sendTyping(conversation.id, isTyping)
    clearTimeout(typingTimeoutRef.current)
    if (isTyping) {
      typingTimeoutRef.current = setTimeout(() => sendTyping(conversation.id, false), 3000)
    }
  }

  const handleSend = ({ content, messageType, file, replyToId, isViewOnce }) => {
    dispatch(sendMessage({ conversationId: conversation.id, content, messageType, file, replyToId, isViewOnce }))
  }

  const handleLoadMore = () => {
    if (thread?.nextCursor) {
      dispatch(fetchMessages({ conversationId: conversation.id, cursor: thread.nextCursor }))
    }
  }

  const handleSearch = async (query) => {
    setSearchQuery(query)
    if (!query.trim()) {
      setSearchResults([])
      return
    }
    const { data } = await messagesApi.search(conversation.id, query)
    setSearchResults(data.results ?? data)
  }

  const setPreference = (payload) => {
    dispatch(updateConversationPreferences({ conversationId: conversation.id, payload }))
  }

  const handleGroupCall = async (callType) => {
    try {
      const { data } = await groupsApi.getDetail(conversation.group.id)
      const members = data.members.filter((m) => m.user.id !== currentUser?.id).map((m) => m.user)
      startGroupCall({ id: conversation.group.id, name: conversation.group.name }, members, callType)
    } catch {
      toast.error('Could not load group members.')
    }
  }

  const handleClearChat = async () => {
    try {
      await chatApi.clearConversation(conversation.id)
      dispatch(fetchMessages({ conversationId: conversation.id }))
      toast.success('Chat cleared for you.')
    } catch {
      toast.error('Could not clear this chat.')
    }
  }

  const refreshThread = () => dispatch(fetchMessages({ conversationId: conversation.id }))

  const title = isGroup ? conversation.group?.name : conversation.other_participant?.username
  const avatarSrc = isGroup ? conversation.group?.avatar : conversation.other_participant?.avatar
  const otherUserId = conversation.other_participant?.id
  const isOtherOnline = otherUserId != null ? onlineUsers[otherUserId] ?? conversation.other_participant?.is_online : false

  const subtitle = useMemo(() => {
    if (isGroup) return `${conversation.group?.member_count ?? ''} members`
    if (isOtherOnline) return 'online'
    return formatLastSeen(conversation.other_participant?.last_seen)
  }, [conversation, isGroup, isOtherOnline])

  const disappearingLabel = DISAPPEARING_OPTIONS.find((o) => o.value === conversation.disappearing_seconds)?.label || 'Off'

  let lastDate = null

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', minWidth: 0 }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          px: 2,
          py: 1.1,
          borderBottom: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
          backdropFilter: 'blur(8px)',
        }}
      >
        <IconButton sx={{ display: { sm: 'none' } }} onClick={() => navigate('/chats')}>
          <ArrowBackIcon />
        </IconButton>
        <UserAvatar src={avatarSrc} name={title} isOnline={isOtherOnline} size={44} />
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="subtitle1" fontWeight={800} noWrap>{title}</Typography>
          <Typography variant="caption" color={isOtherOnline ? 'success.main' : 'text.secondary'} fontWeight={isOtherOnline ? 700 : 400}>
            {subtitle}
          </Typography>
        </Box>
        <IconButton aria-label="Search" onClick={() => setSearchOpen((prev) => !prev)}>
          <SearchIcon />
        </IconButton>
        {isGroup ? (
          <>
            <IconButton aria-label="Start group video call" onClick={() => handleGroupCall('video')}><VideocamOutlinedIcon /></IconButton>
            <IconButton aria-label="Start group voice call" onClick={() => handleGroupCall('audio')}><CallOutlinedIcon /></IconButton>
          </>
        ) : (
          <>
            <IconButton aria-label="Start video call" onClick={() => startCall(conversation.other_participant, 'video')}><VideocamOutlinedIcon /></IconButton>
            <IconButton aria-label="Start voice call" onClick={() => startCall(conversation.other_participant, 'audio')}><CallOutlinedIcon /></IconButton>
          </>
        )}
        <IconButton onClick={(e) => setMenuAnchor(e.currentTarget)}><MoreVertIcon /></IconButton>
        <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
          {isGroup && (
            <MenuItem onClick={() => { navigate(`/groups/${conversation.group.id}/info`); setMenuAnchor(null) }}>
              <InfoOutlinedIcon fontSize="small" sx={{ mr: 1.5 }} /> Group info
            </MenuItem>
          )}
          <MenuItem onClick={() => { setPreference({ is_muted: !conversation.is_muted }); setMenuAnchor(null) }}>
            {conversation.is_muted ? <VolumeUpOutlinedIcon fontSize="small" sx={{ mr: 1.5 }} /> : <VolumeOffOutlinedIcon fontSize="small" sx={{ mr: 1.5 }} />}
            {conversation.is_muted ? 'Unmute notifications' : 'Mute notifications'}
          </MenuItem>
          <MenuItem onClick={() => { setPreference({ is_pinned: !conversation.is_pinned }); setMenuAnchor(null) }}>
            <PushPinOutlinedIcon fontSize="small" sx={{ mr: 1.5 }} /> {conversation.is_pinned ? 'Unpin chat' : 'Pin chat'}
          </MenuItem>
          <MenuItem onClick={() => { setPreference({ is_archived: !conversation.is_archived }); setMenuAnchor(null) }}>
            {conversation.is_archived ? <UnarchiveOutlinedIcon fontSize="small" sx={{ mr: 1.5 }} /> : <ArchiveOutlinedIcon fontSize="small" sx={{ mr: 1.5 }} />}
            {conversation.is_archived ? 'Unarchive chat' : 'Archive chat'}
          </MenuItem>
          <Divider />
          <MenuItem onClick={(e) => { setDisappearingAnchor(e.currentTarget); setMenuAnchor(null) }}>
            <TimerOutlinedIcon fontSize="small" sx={{ mr: 1.5 }} />
            Disappearing messages
            <Chip label={disappearingLabel} size="small" sx={{ ml: 'auto', height: 20, fontSize: 10 }} />
          </MenuItem>
          <MenuItem onClick={() => { navigate(`/media/${conversation.id}`); setMenuAnchor(null) }}>
            Media, links and docs
          </MenuItem>
          <MenuItem onClick={() => { handleClearChat(); setMenuAnchor(null) }}>
            <DeleteSweepOutlinedIcon fontSize="small" sx={{ mr: 1.5, color: 'error.main' }} />
            <Typography color="error.main">Clear chat</Typography>
          </MenuItem>
        </Menu>
        <Menu anchorEl={disappearingAnchor} open={Boolean(disappearingAnchor)} onClose={() => setDisappearingAnchor(null)}>
          {DISAPPEARING_OPTIONS.map((option) => (
            <MenuItem
              key={option.value}
              selected={conversation.disappearing_seconds === option.value}
              onClick={() => {
                setPreference({ disappearing_seconds: option.value })
                setDisappearingAnchor(null)
                toast.success(option.value ? `New messages disappear after ${option.label.toLowerCase()}.` : 'Disappearing messages turned off.')
              }}
            >
              {option.label}
            </MenuItem>
          ))}
        </Menu>
      </Box>

      {conversation.disappearing_seconds > 0 && (
        <Chip
          icon={<TimerOutlinedIcon />}
          label={`Disappearing messages: ${disappearingLabel}`}
          size="small"
          sx={{ alignSelf: 'center', my: 0.8, bgcolor: 'rgba(18,184,134,0.10)', color: 'primary.main' }}
        />
      )}

      {searchOpen && (
        <Box sx={{ px: 2, py: 1, borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
          <InputBase
            fullWidth
            placeholder="Search in this chat"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            sx={{ bgcolor: 'action.hover', px: 1.5, py: 0.5, borderRadius: 3 }}
          />
          {searchQuery && (
            <Typography variant="caption" color="text.secondary">
              {searchResults.length} result(s) found
            </Typography>
          )}
        </Box>
      )}

      <Box
        className="chat-wallpaper"
        sx={{
          flexGrow: 1,
          overflowY: 'auto',
          position: 'relative',
          bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#06130f' : '#f4fbf8'),
        }}
      >
        {thread?.status === 'loading' && messages.length === 0 && <LoadingSpinner />}
        {thread?.nextCursor && (
          <Box sx={{ textAlign: 'center', py: 1 }}>
            <Typography variant="caption" color="primary" sx={{ cursor: 'pointer' }} onClick={handleLoadMore}>
              Load earlier messages
            </Typography>
          </Box>
        )}
        {messages.map((message) => {
          const messageDate = message.created_at.slice(0, 10)
          const showSeparator = messageDate !== lastDate
          lastDate = messageDate
          const isOutgoing = message.sender?.id === currentUser?.id
          return (
            <Box key={message.id}>
              {showSeparator && <DateSeparator date={message.created_at} />}
              <MessageBubble
                message={message}
                isOutgoing={isOutgoing}
                showSender={isGroup}
                onReply={setReplyingTo}
                onForward={setForwardMessage}
                onEdit={(m) => {
                  const content = prompt('Edit message', m.content)
                  if (content != null && content !== m.content) {
                    dispatch(editMessage({ messageId: m.id, content }))
                  }
                }}
                onDeleteForMe={(id) => dispatch(deleteMessageForMe({ messageId: id, conversationId: conversation.id }))}
                onDeleteForEveryone={(id) => dispatch(deleteMessageForEveryone(id))}
                onReact={(id, emoji) => dispatch(reactToMessage({ messageId: id, emoji }))}
                onTogglePin={async (id) => { await messagesApi.pin(id); refreshThread() }}
                onToggleStar={async (id) => { await messagesApi.star(id); refreshThread() }}
                onOpenMedia={async (message) => {
                  if (!message.is_view_once) return
                  try {
                    await messagesApi.markViewed(message.id)
                    refreshThread()
                  } catch {
                    toast.error('Could not open this view-once message.')
                  }
                }}
              />
            </Box>
          )
        })}
        <div ref={bottomRef} />
      </Box>

      <TypingIndicator typingUsers={typingUsers} />
      <MessageInput
        onSend={handleSend}
        onTyping={handleTyping}
        replyingTo={replyingTo}
        onCancelReply={() => setReplyingTo(null)}
      />
      <ForwardDialog message={forwardMessage} open={Boolean(forwardMessage)} onClose={() => setForwardMessage(null)} />
    </Box>
  )
}
