import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';

import '../core/api_client.dart';
import '../models/models.dart';
import '../providers/chat_provider.dart';
import '../theme.dart';
import '../widgets/user_avatar.dart';

class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key, required this.conversation});

  final Conversation conversation;

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _input = TextEditingController();
  final _scroll = ScrollController();
  final _picker = ImagePicker();
  ChatProvider? _chat;
  int _lastMessageCount = 0;
  Timer? _typingStop;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_chat == null) {
      _chat = context.read<ChatProvider>();
      _chat!.loadMessages(widget.conversation.id).then((_) => _scrollToBottom());
    }
  }

  @override
  void dispose() {
    _typingStop?.cancel();
    _chat?.socket.leave(widget.conversation.id);
    _input.dispose();
    _scroll.dispose();
    super.dispose();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_scroll.hasClients) return;
      _scroll.animateTo(
        _scroll.position.maxScrollExtent,
        duration: const Duration(milliseconds: 260),
        curve: Curves.easeOut,
      );
    });
  }

  void _onTextChanged(String value) {
    if (value.isEmpty) {
      _chat?.setTyping(widget.conversation.id, false);
      return;
    }
    _chat?.setTyping(widget.conversation.id, true);
    _typingStop?.cancel();
    _typingStop = Timer(const Duration(seconds: 3), () {
      _chat?.setTyping(widget.conversation.id, false);
    });
  }

  Future<void> _send() async {
    final text = _input.text.trim();
    if (text.isEmpty) return;
    _input.clear();
    try {
      await _chat!.sendText(widget.conversation.id, text);
      _scrollToBottom();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
    }
  }

  Future<void> _pickImage() async {
    try {
      final picked = await _picker.pickImage(source: ImageSource.gallery, imageQuality: 82);
      if (picked == null) return;
      final bytes = await picked.readAsBytes();
      await _chat!.sendMedia(
        widget.conversation.id,
        bytes: bytes,
        fileName: picked.name,
        messageType: 'image',
      );
      _scrollToBottom();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Could not attach image: $e')));
    }
  }

  Future<void> _showMessageActions(ChatMessage message) async {
    final isMine = message.sender?.id == _chat?.currentUserId;
    final action = await showModalBottomSheet<String>(
      context: context,
      showDragHandle: true,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.copy_rounded),
              title: const Text('Copy text'),
              onTap: () => Navigator.pop(context, 'copy'),
            ),
            ListTile(
              leading: const Icon(Icons.emoji_emotions_outlined),
              title: const Text('React with 👍'),
              onTap: () => Navigator.pop(context, 'react'),
            ),
            ListTile(
              leading: const Icon(Icons.delete_outline_rounded),
              title: const Text('Delete for me'),
              onTap: () => Navigator.pop(context, 'delete_me'),
            ),
            if (isMine)
              ListTile(
                leading: const Icon(Icons.delete_forever_rounded, color: Colors.red),
                title: const Text('Delete for everyone', style: TextStyle(color: Colors.red)),
                onTap: () => Navigator.pop(context, 'delete_all'),
              ),
          ],
        ),
      ),
    );
    if (!mounted || action == null) return;
    switch (action) {
      case 'copy':
        await Clipboard.setData(ClipboardData(text: message.content));
        break;
      case 'react':
        await _chat!.react(message.id, '👍');
        break;
      case 'delete_me':
        await _chat!.deleteForMe(widget.conversation.id, message.id);
        break;
      case 'delete_all':
        await _chat!.deleteForEveryone(widget.conversation.id, message.id);
        break;
    }
  }

  Future<void> _openViewOnce(ChatMessage message) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('View once'),
        content: const Text('This media can only be opened once. Continue?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Open')),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      await ApiClient.instance.post('/chat/messages/${message.id}/viewed/');
      await _chat!.loadMessages(widget.conversation.id);
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not open media.')));
    }
  }

  Future<void> _applyPreference(Map<String, dynamic> payload) async {
    try {
      await _chat!.updatePreferences(widget.conversation.id, payload);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
    }
  }

  Future<void> _clearChat() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Clear chat?'),
        content: const Text('This hides the conversation history for you only.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Clear')),
        ],
      ),
    );
    if (confirmed != true) return;
    await _chat!.clearChat(widget.conversation.id);
  }

  @override
  Widget build(BuildContext context) {
    final chat = context.watch<ChatProvider>();
    final messages = chat.messages[widget.conversation.id] ?? [];
    if (messages.length != _lastMessageCount) {
      final shouldScroll = messages.length > _lastMessageCount;
      _lastMessageCount = messages.length;
      if (shouldScroll) _scrollToBottom();
    }
    final typing = chat.typingUsers(widget.conversation.id);
    final conversation = _currentConversation(chat) ?? widget.conversation;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 0,
        title: Row(
          children: [
            UserAvatar(
              src: conversation.avatar,
              name: conversation.title,
              size: 40,
              isOnline: conversation.otherParticipant?.isOnline ?? false,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    conversation.title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                  ),
                  Text(
                    typing.isNotEmpty
                        ? '${typing.first} is typing...'
                        : conversation.isGroup
                            ? '${conversation.groupMemberCount} members'
                            : (conversation.otherParticipant?.isOnline ?? false) ? 'online' : 'last seen recently',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 11,
                      color: typing.isNotEmpty || (conversation.otherParticipant?.isOnline ?? false)
                          ? CxgColors.green500
                          : CxgColors.muted,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.call_outlined),
            tooltip: 'Call',
            onPressed: () => ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('Calls are available from the ConnectXGEN web app.')),
            ),
          ),
          PopupMenuButton<String>(
            onSelected: (value) {
              switch (value) {
                case 'mute':
                  _applyPreference({'is_muted': !conversation.isMuted});
                  break;
                case 'pin':
                  _applyPreference({'is_pinned': !conversation.isPinned});
                  break;
                case 'archive':
                  _applyPreference({'is_archived': !conversation.isArchived});
                  break;
                case 'clear':
                  _clearChat();
                  break;
              }
            },
            itemBuilder: (context) => [
              PopupMenuItem(
                value: 'mute',
                child: Text(conversation.isMuted ? 'Unmute notifications' : 'Mute notifications'),
              ),
              PopupMenuItem(
                value: 'pin',
                child: Text(conversation.isPinned ? 'Unpin chat' : 'Pin chat'),
              ),
              PopupMenuItem(
                value: 'archive',
                child: Text(conversation.isArchived ? 'Unarchive chat' : 'Archive chat'),
              ),
              const PopupMenuItem(value: 'clear', child: Text('Clear chat')),
            ],
          ),
        ],
      ),
      body: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: isDark
                ? const [Color(0xFF06130F), Color(0xFF08251C)]
                : const [Color(0xFFF4FBF8), Color(0xFFEAF8F2)],
          ),
        ),
        child: Column(
          children: [
            Expanded(
              child: messages.isEmpty && (chat.messagesLoading[widget.conversation.id] ?? false)
                  ? const Center(child: CircularProgressIndicator())
                  : messages.isEmpty
                      ? const Center(
                          child: Text(
                            'No messages yet. Say hello!',
                            style: TextStyle(color: CxgColors.muted),
                          ),
                        )
                      : ListView.builder(
                          controller: _scroll,
                          padding: const EdgeInsets.fromLTRB(12, 12, 12, 8),
                          itemCount: messages.length,
                          itemBuilder: (context, index) {
                            final message = messages[index];
                            final isMine = message.sender?.id == chat.currentUserId;
                            final showDate = index == 0 ||
                                !DateUtils.isSameDay(
                                  messages[index - 1].createdAt,
                                  message.createdAt,
                                );
                            return Column(
                              children: [
                                if (showDate) _DateDivider(date: message.createdAt),
                                _MessageBubble(
                                  message: message,
                                  isMine: isMine,
                                  showSender: conversation.isGroup,
                                  onLongPress: () => _showMessageActions(message),
                                  onViewOnce: () => _openViewOnce(message),
                                ),
                              ],
                            );
                          },
                        ),
            ),
            if (typing.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(left: 20, bottom: 4),
                child: Row(
                  children: [
                    const SizedBox(
                      width: 10,
                      height: 10,
                      child: CircularProgressIndicator(strokeWidth: 1.6),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      '${typing.first} is typing...',
                      style: const TextStyle(fontSize: 11.5, color: CxgColors.muted),
                    ),
                  ],
                ),
              ),
            SafeArea(
              top: false,
              child: Container(
                padding: const EdgeInsets.fromLTRB(8, 8, 8, 8),
                color: Theme.of(context).appBarTheme.backgroundColor,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    IconButton(
                      onPressed: _pickImage,
                      icon: const Icon(Icons.add_photo_alternate_outlined),
                      tooltip: 'Send image',
                    ),
                    Expanded(
                      child: TextField(
                        controller: _input,
                        onChanged: _onTextChanged,
                        minLines: 1,
                        maxLines: 4,
                        textCapitalization: TextCapitalization.sentences,
                        decoration: const InputDecoration(
                          hintText: 'Type a message',
                          isDense: true,
                          contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                    ValueListenableBuilder<TextEditingValue>(
                      valueListenable: _input,
                      builder: (context, value, child) {
                        final hasText = value.text.trim().isNotEmpty;
                        return IconButton.filled(
                          onPressed: hasText ? _send : null,
                          style: IconButton.styleFrom(
                            backgroundColor: CxgColors.green700,
                            disabledBackgroundColor: CxgColors.green700.withValues(alpha: 0.2),
                            foregroundColor: Colors.white,
                          ),
                          icon: Icon(hasText ? Icons.send_rounded : Icons.mic_none_rounded),
                        );
                      },
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Conversation? _currentConversation(ChatProvider chat) {
    for (final item in [...chat.conversations, ...chat.archivedConversations]) {
      if (item.id == widget.conversation.id) return item;
    }
    return null;
  }
}

class _DateDivider extends StatelessWidget {
  const _DateDivider({this.date});

  final DateTime? date;

  @override
  Widget build(BuildContext context) {
    final text = date == null
        ? ''
        : DateUtils.isSameDay(date, DateTime.now())
            ? 'Today'
            : DateFormat.yMMMMd().format(date!);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
        decoration: BoxDecoration(
          color: Theme.of(context).colorScheme.surface.withValues(alpha: 0.85),
          borderRadius: BorderRadius.circular(99),
        ),
        child: Text(
          text,
          style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: CxgColors.muted),
        ),
      ),
    );
  }
}

class _MessageBubble extends StatelessWidget {
  const _MessageBubble({
    required this.message,
    required this.isMine,
    required this.showSender,
    required this.onLongPress,
    required this.onViewOnce,
  });

  final ChatMessage message;
  final bool isMine;
  final bool showSender;
  final VoidCallback onLongPress;
  final VoidCallback onViewOnce;

  String get _time => message.createdAt == null ? '' : DateFormat.Hm().format(message.createdAt!);

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bubbleColor = isMine
        ? null
        : (isDark ? const Color(0xFF102A22) : Colors.white);
    const textColor = Colors.white;

    return Align(
      alignment: isMine ? Alignment.centerRight : Alignment.centerLeft,
      child: GestureDetector(
        onLongPress: onLongPress,
        child: Container(
          constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * 0.76),
          margin: const EdgeInsets.symmetric(vertical: 3),
          padding: const EdgeInsets.fromLTRB(12, 8, 12, 6),
          decoration: BoxDecoration(
            color: bubbleColor,
            gradient: isMine ? CxgColors.gradient : null,
            borderRadius: BorderRadius.only(
              topLeft: const Radius.circular(18),
              topRight: const Radius.circular(18),
              bottomLeft: Radius.circular(isMine ? 18 : 6),
              bottomRight: Radius.circular(isMine ? 6 : 18),
            ),
            boxShadow: [
              BoxShadow(
                color: CxgColors.green900.withValues(alpha: 0.08),
                blurRadius: 10,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (showSender && !isMine && message.sender != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 4),
                  child: Text(
                    message.sender!.displayName,
                    style: const TextStyle(
                      color: CxgColors.green700,
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              if (message.isForwarded)
                const Padding(
                  padding: EdgeInsets.only(bottom: 2),
                  child: Text(
                    'Forwarded',
                    style: TextStyle(fontStyle: FontStyle.italic, fontSize: 10, color: CxgColors.muted),
                  ),
                ),
              if (message.isViewOnce && !isMine)
                message.file == null
                    ? Row(
                        children: [
                          Icon(Icons.lock_outline_rounded, size: 18, color: isMine ? Colors.white70 : CxgColors.muted),
                          const SizedBox(width: 8),
                          Text(
                            'View-once media opened',
                            style: TextStyle(color: isMine ? Colors.white70 : CxgColors.muted, fontSize: 12.5),
                          ),
                        ],
                      )
                    : InkWell(
                        onTap: onViewOnce,
                        child: Row(
                          children: [
                            Icon(Icons.visibility_outlined, size: 20, color: isMine ? Colors.white : CxgColors.green700),
                            const SizedBox(width: 8),
                            Text(
                              'View once · tap to open',
                              style: TextStyle(
                                color: isMine ? Colors.white : CxgColors.green700,
                                fontSize: 12.5,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      )
              else if (message.messageType == 'image' && message.file != null)
                ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: Image.network(
                    message.file!,
                    width: 240,
                    fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) => const Icon(Icons.broken_image_outlined),
                  ),
                )
              else if (message.messageType == 'video')
                Row(
                  children: [
                    Icon(Icons.play_circle_fill_rounded, color: isMine ? Colors.white : CxgColors.green700),
                    const SizedBox(width: 6),
                    Text('Video', style: TextStyle(color: isMine ? textColor : CxgColors.ink)),
                  ],
                )
              else if (message.messageType == 'audio' || message.messageType == 'voice')
                Row(
                  children: [
                    Icon(Icons.play_arrow_rounded, color: isMine ? Colors.white : CxgColors.green700),
                    const SizedBox(width: 6),
                    Text('Voice message', style: TextStyle(color: isMine ? textColor : CxgColors.ink)),
                  ],
                )
              else if (message.messageType == 'document')
                Row(
                  children: [
                    Icon(Icons.insert_drive_file_outlined, color: isMine ? Colors.white : CxgColors.green700),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        message.fileName.isEmpty ? 'Document' : message.fileName,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(color: isMine ? textColor : CxgColors.ink),
                      ),
                    ),
                  ],
                ),
              if (message.content.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: 2),
                  child: Text(
                    message.content,
                    style: TextStyle(
                      fontSize: 14,
                      height: 1.35,
                      color: isMine ? textColor : (isDark ? Colors.white : CxgColors.ink),
                    ),
                  ),
                ),
              const SizedBox(height: 4),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (message.reactions.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(right: 6),
                      child: Text(
                        message.reactions
                            .map((r) => asMap(r)['emoji']?.toString() ?? '')
                            .where((e) => e.isNotEmpty)
                            .join(' '),
                        style: const TextStyle(fontSize: 12),
                      ),
                    ),
                  if (message.isEdited)
                    Text(
                      'edited · ',
                      style: TextStyle(
                        fontSize: 9.5,
                        color: isMine ? Colors.white70 : CxgColors.muted,
                      ),
                    ),
                  Text(
                    _time,
                    style: TextStyle(
                      fontSize: 9.5,
                      color: isMine ? Colors.white70 : CxgColors.muted,
                    ),
                  ),
                  if (isMine) ...[
                    const SizedBox(width: 4),
                    Icon(
                      message.deliveryStatus == 'read'
                          ? Icons.done_all_rounded
                          : message.deliveryStatus == 'delivered'
                              ? Icons.done_all_rounded
                              : Icons.done_rounded,
                      size: 13,
                      color: message.deliveryStatus == 'read'
                          ? const Color(0xFF7DD3FC)
                          : Colors.white70,
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
