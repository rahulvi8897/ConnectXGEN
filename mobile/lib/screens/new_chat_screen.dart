import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/models.dart';
import '../providers/chat_provider.dart';
import '../widgets/empty_state.dart';
import '../widgets/user_avatar.dart';
import 'chat_screen.dart';

class NewChatScreen extends StatefulWidget {
  const NewChatScreen({super.key});

  @override
  State<NewChatScreen> createState() => _NewChatScreenState();
}

class _NewChatScreenState extends State<NewChatScreen> {
  final _search = TextEditingController();
  List<AppUser> _results = [];
  bool _loading = false;
  Timer? _debounce;

  @override
  void dispose() {
    _search.dispose();
    _debounce?.cancel();
    super.dispose();
  }

  void _onChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 350), () => _searchUsers(value));
  }

  Future<void> _searchUsers(String query) async {
    if (query.trim().isEmpty) {
      setState(() => _results = []);
      return;
    }
    setState(() => _loading = true);
    try {
      final results = await context.read<ChatProvider>().searchUsers(query.trim());
      if (mounted) setState(() => _results = results);
    } catch (_) {
      if (mounted) setState(() => _results = []);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _openChat(AppUser user) async {
    final chat = context.read<ChatProvider>();
    final conversation = await chat.startDirect(user.id);
    if (!mounted) return;
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(
        builder: (_) => ChatScreen(conversation: conversation),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('New chat')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
            child: TextField(
              controller: _search,
              autofocus: true,
              onChanged: _onChanged,
              decoration: const InputDecoration(
                hintText: 'Search by username or email',
                prefixIcon: Icon(Icons.search_rounded),
              ),
            ),
          ),
          if (_loading) const LinearProgressIndicator(minHeight: 2),
          Expanded(
            child: _results.isEmpty
                ? EmptyState(
                    icon: Icons.person_search_rounded,
                    title: _search.text.trim().isEmpty ? 'Find someone new' : 'No users found',
                    subtitle: 'Search by username, name or email to start a conversation.',
                  )
                : ListView.separated(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    itemCount: _results.length,
                    separatorBuilder: (_, __) => const Divider(indent: 78),
                    itemBuilder: (context, index) {
                      final user = _results[index];
                      return ListTile(
                        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                        leading: UserAvatar(
                          src: user.avatar,
                          name: user.displayName,
                          isOnline: user.isOnline,
                          size: 48,
                        ),
                        title: Text(user.displayName, style: const TextStyle(fontWeight: FontWeight.w800)),
                        subtitle: Text(
                          user.about.isEmpty ? '@${user.username}' : user.about,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        trailing: const Icon(Icons.chat_bubble_outline_rounded),
                        onTap: () => _openChat(user),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}
