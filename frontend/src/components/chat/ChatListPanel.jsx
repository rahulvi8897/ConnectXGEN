import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useParams } from 'react-router-dom'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import InputBase from '@mui/material/InputBase'
import Tooltip from '@mui/material/Tooltip'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Chip from '@mui/material/Chip'
import AddCommentOutlinedIcon from '@mui/icons-material/AddCommentOutlined'
import SearchIcon from '@mui/icons-material/Search'
import ChatListItem from './ChatListItem'
import NewChatDialog from './NewChatDialog'
import LoadingSpinner from '../common/LoadingSpinner'
import EmptyState from '../common/EmptyState'
import { fetchConversations, updateConversationPreferences } from '../../redux/slices/chatSlice'
import { chatApi } from '../../api/chat'
import { messagesApi } from '../../api/messages'

export default function ChatListPanel() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { conversationId } = useParams()
  const { conversations, conversationsStatus } = useSelector((state) => state.chat)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [tab, setTab] = useState(0)
  const [archived, setArchived] = useState([])
  const [archivedLoading, setArchivedLoading] = useState(false)
  const [messageResults, setMessageResults] = useState([])

  useEffect(() => {
    dispatch(fetchConversations())
  }, [dispatch])

  useEffect(() => {
    if (tab !== 2) return
    let active = true
    setArchivedLoading(true)
    chatApi
      .listConversations(true)
      .then(({ data }) => {
        if (active) setArchived(data.results || [])
      })
      .finally(() => active && setArchivedLoading(false))
    return () => {
      active = false
    }
  }, [tab])

  useEffect(() => {
    if (search.trim().length < 2) {
      setMessageResults([])
      return
    }
    let active = true
    const timeout = setTimeout(() => {
      messagesApi
        .globalSearch(search.trim())
        .then(({ data }) => {
          if (active) setMessageResults(data.results || data || [])
        })
        .catch(() => active && setMessageResults([]))
    }, 300)
    return () => {
      active = false
      clearTimeout(timeout)
    }
  }, [search])

  const source = tab === 2 ? archived : conversations
  const filtered = useMemo(() => {
    let items = source
    if (tab === 1) items = items.filter((c) => c.unread_count > 0)
    if (!search.trim()) return items
    const q = search.toLowerCase()
    return items.filter((c) => {
      const name = c.conversation_type === 'group' ? c.group?.name : c.other_participant?.username
      return name?.toLowerCase().includes(q)
    })
  }, [source, search, tab])

  const setPreference = (conversation, payload) => {
    if (conversation.is_archived && payload.is_archived === false) {
      setArchived((prev) => prev.filter((c) => c.id !== conversation.id))
    }
    dispatch(updateConversationPreferences({ conversationId: conversation.id, payload }))
  }

  return (
    <Box
      sx={{
        width: { xs: '100%', sm: 390 },
        flexShrink: 0,
        borderRight: 1,
        borderColor: 'divider',
        display: { xs: conversationId ? 'none' : 'flex', sm: 'flex' },
        flexDirection: 'column',
        bgcolor: 'background.paper',
        position: 'relative',
      }}
    >
      <Box sx={{ px: 2.5, pt: 2.2, pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box>
            <Typography variant="h6" fontWeight={900} sx={{ letterSpacing: '-0.03em' }}>
              Chats
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {conversations.length} conversations · {conversations.filter((c) => c.unread_count > 0).length} unread
            </Typography>
          </Box>
          <Tooltip title="New chat">
            <IconButton
              onClick={() => setDialogOpen(true)}
              sx={{ bgcolor: 'rgba(18,184,134,0.10)', color: 'primary.main', '&:hover': { bgcolor: 'rgba(18,184,134,0.18)' } }}
            >
              <AddCommentOutlinedIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      <Box sx={{ px: 2, pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'action.hover', borderRadius: 3, px: 1.5, py: 0.6 }}>
          <SearchIcon fontSize="small" color="action" />
          <InputBase fullWidth placeholder="Search chats..." value={search} onChange={(e) => setSearch(e.target.value)} sx={{ fontSize: 14 }} />
          {search && (
            <Chip label={`${filtered.length}`} size="small" sx={{ height: 20, fontSize: 10 }} />
          )}
        </Box>
      </Box>

      <Tabs
        value={tab}
        onChange={(_, value) => setTab(value)}
        variant="fullWidth"
        sx={{ minHeight: 40, px: 0.5, '& .MuiTab-root': { minHeight: 40, fontSize: 12.5, fontWeight: 800, textTransform: 'none' } }}
      >
        <Tab label="All" />
        <Tab label={`Unread${conversations.filter((c) => c.unread_count > 0).length ? ` · ${conversations.filter((c) => c.unread_count > 0).length}` : ''}`} />
        <Tab label={`Archived${archived.length ? ` · ${archived.length}` : ''}`} />
      </Tabs>

      {search.trim().length >= 2 && messageResults.length > 0 && (
        <Box sx={{ px: 2, pb: 1, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="overline" color="text.secondary" sx={{ fontSize: 10, fontWeight: 800 }}>
            Messages
          </Typography>
          {messageResults.slice(0, 4).map((message) => (
            <Box
              key={message.id}
              onClick={() => navigate(`/chats/${message.conversation}`)}
              sx={{ py: 0.8, px: 1, borderRadius: 2, cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}
            >
              <Typography variant="caption" fontWeight={800} noWrap display="block">
                {message.sender?.username || 'Message'}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap display="block">
                {message.content || `📎 ${message.message_type}`}
              </Typography>
            </Box>
          ))}
        </Box>
      )}

      <Box sx={{ flexGrow: 1, overflowY: 'auto' }}>
        {((tab === 2 ? archivedLoading : conversationsStatus === 'loading') && filtered.length === 0) && <LoadingSpinner />}
        {!archivedLoading && conversationsStatus !== 'loading' && filtered.length === 0 && messageResults.length === 0 && (
          <EmptyState
            title={tab === 2 ? 'Nothing archived' : tab === 1 ? 'All caught up' : 'No chats yet'}
            subtitle={tab === 2 ? 'Archive chats from the chat menu.' : 'Start a new conversation using the button above.'}
          />
        )}
        {filtered.map((conversation) => (
          <ChatListItem
            key={conversation.id}
            conversation={conversation}
            isActive={conversation.id === conversationId}
            onClick={() => navigate(`/chats/${conversation.id}`)}
            onTogglePin={() => setPreference(conversation, { is_pinned: !conversation.is_pinned })}
            onToggleMute={() => setPreference(conversation, { is_muted: !conversation.is_muted })}
            onToggleArchive={() => setPreference(conversation, { is_archived: !conversation.is_archived })}
            onMarkUnread={async () => {
              await chatApi.markUnread(conversation.id)
              dispatch(fetchConversations())
            }}
            onViewInfo={() => {
              if (conversation.conversation_type === 'group') navigate(`/groups/${conversation.group.id}/info`)
              else navigate(`/chats/${conversation.id}`)
            }}
          />
        ))}
      </Box>

      <NewChatDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </Box>
  )
}
