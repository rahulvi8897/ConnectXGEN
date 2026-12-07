import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';

import '../models/models.dart';
import '../providers/chat_provider.dart';
import '../theme.dart';
import '../widgets/empty_state.dart';
import '../widgets/user_avatar.dart';
import 'status_viewer_screen.dart';

class StatusScreen extends StatelessWidget {
  const StatusScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final chat = context.watch<ChatProvider>();
    final mine = chat.statuses.where((s) => s.user.id == chat.currentUserId).toList();
    final others = chat.statuses.where((s) => s.user.id != chat.currentUserId).toList();
    final groups = <int, List<StatusItem>>{};
    for (final item in others) {
      groups.putIfAbsent(item.user.id, () => []).add(item);
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('Status'),
        actions: [
          IconButton(
            tooltip: 'Refresh',
            onPressed: () => chat.loadStatuses(),
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _compose(context),
        backgroundColor: CxgColors.green700,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_rounded),
        label: const Text('Add status'),
      ),
      body: RefreshIndicator(
        onRefresh: () => chat.loadStatuses(),
        child: chat.statuses.isEmpty
            ? ListView(
                children: const [
                  SizedBox(height: 80),
                  EmptyState(
                    icon: Icons.donut_large_rounded,
                    title: 'No status updates',
                    subtitle: 'Share a text or photo status that disappears after 24 hours.',
                  ),
                ],
              )
            : ListView(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 90),
                children: [
                  const _SectionLabel('My status'),
                  _StatusTile(
                    user: chat.statuses.isNotEmpty && mine.isNotEmpty ? mine.first.user : null,
                    name: mine.isEmpty ? 'My status' : mine.first.user.displayName,
                    subtitle: mine.isEmpty ? 'Tap to add a status' : '${mine.length} update(s) · ${_time(mine.first.createdAt)}',
                    avatar: mine.isEmpty ? null : mine.first.user.avatar,
                    isMine: true,
                    onTap: () {
                      if (mine.isEmpty) {
                        _compose(context);
                      } else {
                        Navigator.of(context).push(MaterialPageRoute(
                          builder: (_) => StatusViewerScreen(items: mine),
                        ));
                      }
                    },
                  ),
                  const SizedBox(height: 20),
                  const _SectionLabel('Recent updates'),
                  if (groups.isEmpty)
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 24),
                      child: Text(
                        'No updates from your contacts yet.',
                        style: TextStyle(color: CxgColors.muted),
                      ),
                    ),
                  ...groups.values.map((items) {
                    final user = items.first.user;
                    final unviewed = items.any((s) => !s.viewedByMe);
                    return _StatusTile(
                      user: user,
                      name: user.displayName,
                      subtitle: '${items.length} update(s) · ${_time(items.first.createdAt)}',
                      avatar: user.avatar,
                      ring: unviewed ? CxgColors.green500 : CxgColors.muted.withValues(alpha: 0.4),
                      onTap: () => Navigator.of(context).push(MaterialPageRoute(
                        builder: (_) => StatusViewerScreen(items: items),
                      )),
                    );
                  }),
                ],
              ),
      ),
    );
  }

  static String _time(DateTime? date) {
    if (date == null) return '';
    if (DateUtils.isSameDay(date, DateTime.now())) return DateFormat.jm().format(date);
    return DateFormat.MMMd().format(date);
  }

  Future<void> _compose(BuildContext context) async {
    final controller = TextEditingController();
    String background = '#0E7C5A';
    final result = await showDialog<String>(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, setState) => AlertDialog(
          title: const Text('Add status'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: controller,
                maxLines: 4,
                maxLength: 700,
                decoration: const InputDecoration(hintText: 'Type your status...'),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                children: ['#0E7C5A', '#0EA5E9', '#7C3AED', '#EA580C', '#111827']
                    .map((color) => GestureDetector(
                          onTap: () => setState(() => background = color),
                          child: Container(
                            width: 32,
                            height: 32,
                            decoration: BoxDecoration(
                              color: Color(int.parse('FF${color.replaceAll('#', '')}', radix: 16)),
                              shape: BoxShape.circle,
                              border: Border.all(
                                color: background == color ? Colors.white : Colors.transparent,
                                width: 3,
                              ),
                            ),
                          ),
                        ))
                    .toList(),
              ),
            ],
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
            FilledButton(
              onPressed: () => Navigator.pop(context, controller.text.trim()),
              child: const Text('Post'),
            ),
          ],
        ),
      ),
    );
    controller.dispose();
    if (result == null || result.isEmpty || !context.mounted) return;
    try {
      await context.read<ChatProvider>().createTextStatus(result, background);
    } catch (e) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
    }
  }
}

class _SectionLabel extends StatelessWidget {
  const _SectionLabel(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10, top: 6),
      child: Text(
        text.toUpperCase(),
        style: const TextStyle(
          fontSize: 10.5,
          fontWeight: FontWeight.w800,
          letterSpacing: 1.2,
          color: CxgColors.muted,
        ),
      ),
    );
  }
}

class _StatusTile extends StatelessWidget {
  const _StatusTile({
    required this.user,
    required this.name,
    required this.subtitle,
    required this.onTap,
    this.avatar,
    this.isMine = false,
    this.ring = CxgColors.green500,
  });

  final AppUser? user;
  final String name;
  final String subtitle;
  final String? avatar;
  final VoidCallback onTap;
  final bool isMine;
  final Color ring;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(2.5),
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(color: isMine ? CxgColors.muted.withValues(alpha: 0.3) : ring, width: 2.2),
              ),
              child: UserAvatar(src: avatar, name: name, size: 52),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(name, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 2),
                  Text(subtitle, style: const TextStyle(fontSize: 12, color: CxgColors.muted)),
                ],
              ),
            ),
            if (isMine)
              Container(
                padding: const EdgeInsets.all(8),
                decoration: const BoxDecoration(
                  color: CxgColors.green100,
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.add_rounded, size: 16, color: CxgColors.green700),
              ),
          ],
        ),
      ),
    );
  }
}
