import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';

import '../models/models.dart';
import '../providers/admin_provider.dart';
import '../theme.dart';
import '../widgets/user_avatar.dart';

class AdminScreen extends StatefulWidget {
  const AdminScreen({super.key});

  @override
  State<AdminScreen> createState() => _AdminScreenState();
}

class _AdminScreenState extends State<AdminScreen> with SingleTickerProviderStateMixin {
  late final TabController _tabs;

  @override
  void initState() {
    super.initState();
    _tabs = TabController(length: 3, vsync: this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<AdminProvider>().loadAll();
    });
  }

  @override
  void dispose() {
    _tabs.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final admin = context.watch<AdminProvider>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Admin console'),
        actions: [
          IconButton(
            tooltip: 'Refresh',
            onPressed: admin.loadAll,
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
        bottom: TabBar(
          controller: _tabs,
          tabs: const [
            Tab(text: 'Users'),
            Tab(text: 'Logins'),
            Tab(text: 'Audit'),
          ],
        ),
      ),
      body: Column(
        children: [
          if (admin.loading) const LinearProgressIndicator(minHeight: 2),
          if (admin.error != null)
            Padding(
              padding: const EdgeInsets.all(12),
              child: Text(admin.error!, style: const TextStyle(color: Colors.red, fontSize: 12)),
            ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
            child: Row(
              children: [
                _Metric(label: 'Users', value: _value(admin.overview, ['users', 'total'])),
                const SizedBox(width: 10),
                _Metric(label: 'Chats', value: _value(admin.overview, ['chats', 'conversations'])),
                const SizedBox(width: 10),
                _Metric(label: 'Messages', value: _value(admin.overview, ['chats', 'messages'])),
                const SizedBox(width: 10),
                _Metric(label: 'Audit', value: _value(admin.overview, ['security', 'audit_events_today'])),
              ],
            ),
          ),
          Expanded(
            child: TabBarView(
              controller: _tabs,
              children: [
                _UsersTab(users: admin.users, onUpdate: admin.updateUser),
                _LoginsTab(items: admin.loginActivity),
                _AuditTab(items: admin.auditLogs),
              ],
            ),
          ),
        ],
      ),
    );
  }

  String _value(Map<String, dynamic> data, List<String> path) {
    dynamic current = data;
    for (final key in path) {
      if (current is Map) {
        current = current[key];
      } else {
        return '—';
      }
    }
    return current == null ? '—' : current.toString();
  }
}

class _Metric extends StatelessWidget {
  const _Metric({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 10),
        decoration: BoxDecoration(
          color: Theme.of(context).cardTheme.color,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: Theme.of(context).dividerTheme.color ?? CxgColors.green100),
        ),
        child: Column(
          children: [
            Text(value, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: CxgColors.green700)),
            Text(label, style: const TextStyle(fontSize: 10.5, color: CxgColors.muted)),
          ],
        ),
      ),
    );
  }
}

class _UsersTab extends StatelessWidget {
  const _UsersTab({required this.users, required this.onUpdate});

  final List<AdminUser> users;
  final Future<void> Function(int userId, Map<String, dynamic> changes) onUpdate;

  @override
  Widget build(BuildContext context) {
    if (users.isEmpty) return const Center(child: Text('No users loaded.'));
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 20),
      itemCount: users.length,
      separatorBuilder: (_, __) => const Divider(indent: 62),
      itemBuilder: (context, index) {
        final user = users[index];
        return ListTile(
          contentPadding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
          leading: UserAvatar(src: user.avatar, name: user.username, size: 42, isOnline: user.isOnline),
          title: Row(
            children: [
              Flexible(
                child: Text(
                  user.username,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
              ),
              if (user.isSuspended)
                const Padding(
                  padding: EdgeInsets.only(left: 6),
                  child: Icon(Icons.block_rounded, size: 14, color: Colors.red),
                ),
            ],
          ),
          subtitle: Text(
            '${user.email} · ${user.lastLoginIp.isEmpty ? 'no IP' : user.lastLoginIp}',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 10.5),
          ),
          trailing: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              DropdownButtonHideUnderline(
                child: DropdownButton<String>(
                  value: user.role,
                  isDense: true,
                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: CxgColors.green700),
                  items: const [
                    DropdownMenuItem(value: 'owner', child: Text('owner')),
                    DropdownMenuItem(value: 'admin', child: Text('admin')),
                    DropdownMenuItem(value: 'moderator', child: Text('moderator')),
                    DropdownMenuItem(value: 'member', child: Text('member')),
                  ],
                  onChanged: (value) {
                    if (value == null || value == user.role) return;
                    onUpdate(user.id, {'role': value}).catchError((Object error) {
                      if (context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$error')));
                      }
                    });
                  },
                ),
              ),
              Switch(
                value: user.isSuspended,
                onChanged: (value) {
                  onUpdate(user.id, {'is_suspended': value}).catchError((Object error) {
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$error')));
                    }
                  });
                },
              ),
            ],
          ),
        );
      },
    );
  }
}

class _LoginsTab extends StatelessWidget {
  const _LoginsTab({required this.items});

  final List<LoginActivity> items;

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) return const Center(child: Text('No login activity.'));
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 20),
      itemCount: items.length,
      separatorBuilder: (_, __) => const Divider(indent: 42),
      itemBuilder: (context, index) {
        final item = items[index];
        return ListTile(
          contentPadding: EdgeInsets.zero,
          leading: Container(
            width: 32,
            height: 32,
            decoration: BoxDecoration(
              color: item.success ? CxgColors.green100 : const Color(0xFFFDECEC),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(
              item.success ? Icons.check_rounded : Icons.close_rounded,
              size: 16,
              color: item.success ? CxgColors.green700 : Colors.red,
            ),
          ),
          title: Text(item.action, style: const TextStyle(fontWeight: FontWeight.w700)),
          subtitle: Text(item.ipAddress.isEmpty ? 'Unknown IP' : item.ipAddress),
          trailing: Text(
            item.createdAt == null ? '' : DateFormat.MMMd().add_jm().format(item.createdAt!),
            style: const TextStyle(fontSize: 10.5, color: CxgColors.muted),
          ),
        );
      },
    );
  }
}

class _AuditTab extends StatelessWidget {
  const _AuditTab({required this.items});

  final List<Map<String, dynamic>> items;

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) return const Center(child: Text('No audit events.'));
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 20),
      itemCount: items.length,
      separatorBuilder: (_, __) => const Divider(indent: 42),
      itemBuilder: (context, index) {
        final item = items[index];
        final actor = (item['actor_username'] ?? 'system').toString();
        return ListTile(
          contentPadding: EdgeInsets.zero,
          leading: const Icon(Icons.history_rounded, color: CxgColors.green700),
          title: Text((item['action'] ?? 'event').toString(), style: const TextStyle(fontWeight: FontWeight.w700)),
          subtitle: Text('$actor · ${item['method'] ?? ''} ${item['path'] ?? ''}', maxLines: 1, overflow: TextOverflow.ellipsis),
          trailing: Text(
            item['created_at'] == null
                ? ''
                : DateFormat.MMMd().add_jm().format(DateTime.tryParse(item['created_at'].toString())?.toLocal() ?? DateTime.now()),
            style: const TextStyle(fontSize: 10.5, color: CxgColors.muted),
          ),
        );
      },
    );
  }
}
