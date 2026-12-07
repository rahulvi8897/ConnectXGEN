import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';

import '../models/models.dart';
import '../providers/chat_provider.dart';
import '../theme.dart';
import '../widgets/empty_state.dart';
import '../widgets/user_avatar.dart';
import 'chat_screen.dart';
import 'new_chat_screen.dart';

class ChatsScreen extends StatefulWidget {
  const ChatsScreen({super.key});

  @override
  State<ChatsScreen> createState() => _ChatsScreenState();
}

class _ChatsScreenState extends State<ChatsScreen> {
  final _search = TextEditingController();
  String _filter = 'all';
  bool _searching = false;

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  List<Conversation> _filtered(List<Conversation> source) {
    var items = source;
    if (_filter == 'unread') items = items.where((c) => c.unreadCount > 0).toList();
    if (_filter == 'pinned') items = items.where((c) => c.isPinned).toList();
    final query = _search.text.trim().toLowerCase();
    if (query.isNotEmpty) {
      items = items.where((c) => c.title.toLowerCase().contains(query)).toList();
    }
    return items;
  }

  @override
  Widget build(BuildContext context) {
    final chat = context.watch<ChatProvider>();
    final items = _filtered(chat.visibleConversations);
    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Chats'),
            Text(
              '${chat.conversations.length} conversations · ${chat.unreadTotal} unread',
              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w500, color: CxgColors.muted),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Search',
            onPressed: () => setState(() => _searching = !_searching),
            icon: Icon(_searching ? Icons.close_rounded : Icons.search_rounded),
          ),
          IconButton(
            tooltip: 'New chat',
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => const NewChatScreen()),
            ),
            icon: const Icon(Icons.add_comment_outlined),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: Column(
        children: [
          if (_searching)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
              child: TextField(
                controller: _search,
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(
                  hintText: 'Search chats...',
                  prefixIcon: Icon(Icons.search_rounded),
                  isDense: true,
                ),
              ),
            ),
          SizedBox(
            height: 48,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
              children: [
                _filterChip('All', 'all'),
                const SizedBox(width: 8),
                _filterChip('Unread', 'unread'),
                const SizedBox(width: 8),
                _filterChip('Pinned', 'pinned'),
              ],
            ),
          ),
          Expanded(
            child: RefreshIndicator(
              onRefresh: () => chat.loadConversations(),
              child: items.isEmpty
                  ? ListView(
                      children: const [
                        SizedBox(height: 80),
                        EmptyState(
                          title: 'No chats here',
                          subtitle: 'Start a new conversation with the compose button.',
                        ),
                      ],
                    )
                  : ListView.separated(
                      padding: const EdgeInsets.only(bottom: 20),
                      itemCount: items.length,
                      separatorBuilder: (_, __) => const Divider(indent: 80, endIndent: 16),
                      itemBuilder: (context, index) => _ConversationTile(
                        conversation: items[index],
                        onTap: () async {
                          await Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => ChatScreen(conversation: items[index]),
                            ),
                          );
                          if (!context.mounted) return;
                          await context.read<ChatProvider>().loadConversations();
                        },
                      ),
                    ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _filterChip(String label, String value) {
    final selected = _filter == value;
    return ChoiceChip(
      label: Text(label),
      selected: selected,
      showCheckmark: false,
      onSelected: (_) => setState(() => _filter = value),
      side: BorderSide.none,
      selectedColor: CxgColors.green100,
      labelStyle: TextStyle(
        fontSize: 12,
        fontWeight: FontWeight.w800,
        color: selected ? CxgColors.green700 : CxgColors.muted,
      ),
    );
  }
}

class _ConversationTile extends StatelessWidget {
  const _ConversationTile({required this.conversation, required this.onTap});

  final Conversation conversation;
  final VoidCallback onTap;

  String get _time {
    final date = conversation.lastMessageAt;
    if (date == null) return '';
    final now = DateTime.now();
    if (DateUtils.isSameDay(now, date)) return DateFormat.Hm().format(date);
    return DateFormat.MMMd().format(date);
  }

  @override
  Widget build(BuildContext context) {
    final last = conversation.lastMessage;
    final preview = last == null ? 'No messages yet' : last.preview;
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
        child: Row(
          children: [
            UserAvatar(
              src: conversation.avatar,
              name: conversation.title,
              size: 52,
              isOnline: conversation.otherParticipant?.isOnline ?? false,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          conversation.title,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: conversation.unreadCount > 0 ? FontWeight.w900 : FontWeight.w700,
                          ),
                        ),
                      ),
                      Text(
                        _time,
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: conversation.unreadCount > 0 ? FontWeight.w800 : FontWeight.w500,
                          color: conversation.unreadCount > 0 ? CxgColors.green700 : CxgColors.muted,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      if (conversation.isPinned)
                        const Padding(
                          padding: EdgeInsets.only(right: 4),
                          child: Icon(Icons.push_pin_rounded, size: 13, color: CxgColors.green500),
                        ),
                      if (conversation.isMuted)
                        const Padding(
                          padding: EdgeInsets.only(right: 4),
                          child: Icon(Icons.volume_off_rounded, size: 13, color: CxgColors.muted),
                        ),
                      Expanded(
                        child: Text(
                          preview,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 12.5, color: CxgColors.muted),
                        ),
                      ),
                      if (conversation.unreadCount > 0)
                        Container(
                          margin: const EdgeInsets.only(left: 8),
                          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                          decoration: BoxDecoration(
                            gradient: CxgColors.gradient,
                            borderRadius: BorderRadius.circular(99),
                          ),
                          child: Text(
                            conversation.unreadCount > 99 ? '99+' : '${conversation.unreadCount}',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
