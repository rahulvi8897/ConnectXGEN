import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';

import '../models/models.dart';
import '../providers/chat_provider.dart';
import '../theme.dart';
import '../widgets/empty_state.dart';
import '../widgets/user_avatar.dart';

class CallsScreen extends StatefulWidget {
  const CallsScreen({super.key});

  @override
  State<CallsScreen> createState() => _CallsScreenState();
}

class _CallsScreenState extends State<CallsScreen> {
  String _filter = 'all';

  @override
  Widget build(BuildContext context) {
    final chat = context.watch<ChatProvider>();
    final items = _filter == 'missed'
        ? chat.calls.where((c) => c.direction == 'incoming' && c.status != 'answered').toList()
        : chat.calls;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Calls'),
        actions: [
          IconButton(
            tooltip: 'Refresh',
            onPressed: () => chat.loadCalls(),
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: Column(
        children: [
          SizedBox(
            height: 50,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              children: [
                _chip('All', 'all'),
                const SizedBox(width: 8),
                _chip('Missed', 'missed'),
              ],
            ),
          ),
          Expanded(
            child: RefreshIndicator(
              onRefresh: () => chat.loadCalls(),
              child: items.isEmpty
                  ? ListView(
                      children: const [
                        SizedBox(height: 80),
                        EmptyState(
                          icon: Icons.call_outlined,
                          title: 'No calls yet',
                          subtitle: 'Voice and video call history will appear here.',
                        ),
                      ],
                    )
                  : ListView.separated(
                      padding: const EdgeInsets.fromLTRB(16, 4, 16, 20),
                      itemCount: items.length,
                      separatorBuilder: (_, __) => const Divider(indent: 72),
                      itemBuilder: (context, index) {
                        final call = items[index];
                        final missed = call.direction == 'incoming' && call.status != 'answered';
                        return ListTile(
                          contentPadding: const EdgeInsets.symmetric(vertical: 2),
                          leading: UserAvatar(
                            src: call.otherParty?.avatar,
                            name: call.otherParty?.displayName ?? 'Unknown',
                            size: 48,
                          ),
                          title: Text(
                            call.otherParty?.displayName ?? 'Unknown',
                            style: TextStyle(
                              fontWeight: FontWeight.w800,
                              color: missed ? Colors.red.shade700 : null,
                            ),
                          ),
                          subtitle: Row(
                            children: [
                              Icon(
                                call.direction == 'outgoing'
                                    ? Icons.call_made_rounded
                                    : Icons.call_received_rounded,
                                size: 14,
                                color: missed ? Colors.red : CxgColors.green500,
                              ),
                              const SizedBox(width: 4),
                              Text(
                                '${_formatDate(call.createdAt)}${call.status == 'answered' ? ' · ${_duration(call.durationSeconds)}' : ' · ${call.status}'}',
                                style: const TextStyle(fontSize: 12),
                              ),
                            ],
                          ),
                          trailing: IconButton(
                            onPressed: () => _showCallInfo(context, call),
                            icon: Icon(
                              call.callType == 'video'
                                  ? Icons.videocam_outlined
                                  : Icons.call_outlined,
                            ),
                          ),
                          onTap: () => _showCallInfo(context, call),
                        );
                      },
                    ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _chip(String label, String value) {
    final selected = _filter == value;
    return ChoiceChip(
      label: Text(label),
      selected: selected,
      showCheckmark: false,
      side: BorderSide.none,
      selectedColor: CxgColors.green100,
      onSelected: (_) => setState(() => _filter = value),
      labelStyle: TextStyle(
        fontSize: 12,
        fontWeight: FontWeight.w800,
        color: selected ? CxgColors.green700 : CxgColors.muted,
      ),
    );
  }

  static String _formatDate(DateTime? date) {
    if (date == null) return '';
    if (DateUtils.isSameDay(date, DateTime.now())) return DateFormat.jm().format(date);
    return DateFormat.MMMd().add_jm().format(date);
  }

  static String _duration(int seconds) {
    final minutes = seconds ~/ 60;
    final rest = seconds % 60;
    return '$minutes:${rest.toString().padLeft(2, '0')}';
  }

  Future<void> _showCallInfo(BuildContext context, CallLogItem call) {
    return showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(call.otherParty?.displayName ?? 'Call'),
        content: Text(
          '${call.callType == 'video' ? 'Video' : 'Voice'} call\n'
          '${call.direction == 'outgoing' ? 'Outgoing' : 'Incoming'} · ${call.status}\n'
          '${_formatDate(call.createdAt)}',
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context), child: const Text('Close')),
          FilledButton(
            onPressed: () {
              final messenger = ScaffoldMessenger.of(context);
              Navigator.pop(context);
              messenger.showSnackBar(
                const SnackBar(content: Text('Live calls are available in the web app.')),
              );
            },
            child: const Text('Start call'),
          ),
        ],
      ),
    );
  }
}
