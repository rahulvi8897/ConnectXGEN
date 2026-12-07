import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/models.dart';
import '../providers/chat_provider.dart';
import '../theme.dart';
import '../widgets/empty_state.dart';
import '../widgets/user_avatar.dart';
import 'chat_screen.dart';

class ContactsScreen extends StatefulWidget {
  const ContactsScreen({super.key});

  @override
  State<ContactsScreen> createState() => _ContactsScreenState();
}

class _ContactsScreenState extends State<ContactsScreen> {
  final _search = TextEditingController();
  bool _favoritesOnly = false;

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  List<Contact> _filtered(List<Contact> source) {
    var items = source;
    if (_favoritesOnly) items = items.where((c) => c.isFavorite).toList();
    final query = _search.text.trim().toLowerCase();
    if (query.isNotEmpty) {
      items = items.where((c) => c.title.toLowerCase().contains(query)).toList();
    }
    items.sort((a, b) => a.title.toLowerCase().compareTo(b.title.toLowerCase()));
    return items;
  }

  Future<void> _openChat(Contact contact) async {
    final chat = context.read<ChatProvider>();
    final conversation = await chat.startDirect(contact.user.id);
    if (!mounted) return;
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => ChatScreen(conversation: conversation)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final chat = context.watch<ChatProvider>();
    final items = _filtered(chat.contacts);
    return Scaffold(
      appBar: AppBar(
        title: const Text('Contacts'),
        actions: [
          IconButton(
            tooltip: 'Add contact',
            onPressed: () => _addContact(context),
            icon: const Icon(Icons.person_add_alt_1_rounded),
          ),
          IconButton(
            tooltip: 'Refresh',
            onPressed: () => chat.loadContacts(),
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: TextField(
              controller: _search,
              onChanged: (_) => setState(() {}),
              decoration: const InputDecoration(
                hintText: 'Search contacts',
                prefixIcon: Icon(Icons.search_rounded),
                isDense: true,
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                FilterChip(
                  label: const Text('Favorites'),
                  selected: _favoritesOnly,
                  showCheckmark: false,
                  side: BorderSide.none,
                  selectedColor: CxgColors.green100,
                  onSelected: (value) => setState(() => _favoritesOnly = value),
                  labelStyle: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: _favoritesOnly ? CxgColors.green700 : CxgColors.muted,
                  ),
                ),
                const Spacer(),
                Text(
                  '${items.length} contacts',
                  style: const TextStyle(fontSize: 11, color: CxgColors.muted),
                ),
              ],
            ),
          ),
          Expanded(
            child: RefreshIndicator(
              onRefresh: () => chat.loadContacts(),
              child: items.isEmpty
                  ? ListView(
                      children: const [
                        SizedBox(height: 60),
                        EmptyState(
                          icon: Icons.contacts_outlined,
                          title: 'No contacts',
                          subtitle: 'Add a contact to find them quickly and start a chat.',
                        ),
                      ],
                    )
                  : ListView.separated(
                      padding: const EdgeInsets.fromLTRB(12, 8, 12, 20),
                      itemCount: items.length,
                      separatorBuilder: (_, __) => const Divider(indent: 72),
                      itemBuilder: (context, index) {
                        final contact = items[index];
                        return ListTile(
                          onTap: () => _openChat(contact),
                          leading: UserAvatar(
                            src: contact.user.avatar,
                            name: contact.title,
                            size: 48,
                            isOnline: contact.user.isOnline,
                          ),
                          title: Text(
                            contact.title,
                            style: const TextStyle(fontWeight: FontWeight.w800),
                          ),
                          subtitle: Text(
                            contact.user.about.isEmpty ? '@${contact.user.username}' : contact.user.about,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          trailing: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              IconButton(
                                onPressed: () => chat.toggleFavorite(contact),
                                icon: Icon(
                                  contact.isFavorite ? Icons.star_rounded : Icons.star_border_rounded,
                                  color: contact.isFavorite ? Colors.amber : CxgColors.muted,
                                ),
                              ),
                              const Icon(Icons.chat_bubble_outline_rounded, size: 20),
                            ],
                          ),
                        );
                      },
                    ),
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _addContact(BuildContext context) async {
    final search = TextEditingController();
    List<AppUser> results = [];
    Timer? debounce;
    final chat = context.read<ChatProvider>();

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (sheetContext) => StatefulBuilder(
        builder: (sheetContext, setState) {
          Future<void> runSearch(String value) async {
            debounce?.cancel();
            debounce = Timer(const Duration(milliseconds: 350), () async {
              if (value.trim().isEmpty) {
                setState(() => results = []);
                return;
              }
              try {
                final users = await chat.searchUsers(value.trim());
                if (sheetContext.mounted) setState(() => results = users);
              } catch (_) {
                if (sheetContext.mounted) setState(() => results = []);
              }
            });
          }

          return Padding(
            padding: EdgeInsets.only(
              left: 16,
              right: 16,
              top: 4,
              bottom: MediaQuery.viewInsetsOf(sheetContext).bottom + 16,
            ),
            child: SizedBox(
              height: MediaQuery.sizeOf(sheetContext).height * 0.62,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text(
                    'Add a contact',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: search,
                    autofocus: true,
                    onChanged: runSearch,
                    decoration: const InputDecoration(
                      hintText: 'Search users by username or email',
                      prefixIcon: Icon(Icons.search_rounded),
                    ),
                  ),
                  const SizedBox(height: 10),
                  Expanded(
                    child: results.isEmpty
                        ? const Center(
                            child: Text(
                              'Search for someone to add them to your contacts.',
                              style: TextStyle(color: CxgColors.muted),
                            ),
                          )
                        : ListView.builder(
                            itemCount: results.length,
                            itemBuilder: (context, index) {
                              final user = results[index];
                              return ListTile(
                                leading: UserAvatar(src: user.avatar, name: user.displayName, size: 40),
                                title: Text(user.displayName),
                                subtitle: Text('@${user.username}'),
                                trailing: FilledButton(
                                  onPressed: () async {
                                    await chat.addContact(user.id);
                                    if (sheetContext.mounted) Navigator.pop(sheetContext);
                                  },
                                  child: const Text('Add'),
                                ),
                              );
                            },
                          ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
    debounce?.cancel();
    search.dispose();
  }
}
