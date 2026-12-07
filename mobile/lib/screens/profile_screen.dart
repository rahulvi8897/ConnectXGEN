import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';

import '../core/api_client.dart';
import '../models/models.dart';
import '../providers/auth_provider.dart';
import '../providers/chat_provider.dart';
import '../providers/theme_provider.dart';
import '../theme.dart';
import '../widgets/brand_mark.dart';
import '../widgets/user_avatar.dart';
import 'admin_screen.dart';
import 'login_screen.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  List<LoginActivity> _activity = [];
  bool _loadingActivity = true;

  @override
  void initState() {
    super.initState();
    _loadActivity();
  }

  Future<void> _loadActivity() async {
    try {
      final data = asMap(await ApiClient.instance.get('/users/me/login-activity/'));
      final items = asList(data['results']).map((e) => LoginActivity.fromJson(e)).take(6).toList();
      if (mounted) setState(() => _activity = items);
    } catch (_) {
      // best effort
    } finally {
      if (mounted) setState(() => _loadingActivity = false);
    }
  }

  Future<void> _logout() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Log out?'),
        content: const Text('You will need to sign in again to access your chats.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Log out')),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    await context.read<ChatProvider>().reset();
    if (!mounted) return;
    await context.read<AuthProvider>().logout();
    if (!mounted) return;
    Navigator.of(context).pushAndRemoveUntil(
      MaterialPageRoute(builder: (_) => const LoginScreen()),
      (_) => false,
    );
  }

  Future<void> _editProfile() async {
    final auth = context.read<AuthProvider>();
    final user = auth.user;
    if (user == null) return;
    final first = TextEditingController(text: user.firstName);
    final last = TextEditingController(text: user.lastName);
    final about = TextEditingController(text: user.about);
    final phone = TextEditingController(text: user.phoneNumber);
    final saved = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Edit profile'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: first, decoration: const InputDecoration(labelText: 'First name')),
              const SizedBox(height: 10),
              TextField(controller: last, decoration: const InputDecoration(labelText: 'Last name')),
              const SizedBox(height: 10),
              TextField(controller: about, maxLines: 2, decoration: const InputDecoration(labelText: 'About')),
              const SizedBox(height: 10),
              TextField(controller: phone, keyboardType: TextInputType.phone, decoration: const InputDecoration(labelText: 'Phone')),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Save')),
        ],
      ),
    );
    if (saved == true) {
      await auth.updateProfile({
        'first_name': first.text.trim(),
        'last_name': last.text.trim(),
        'about': about.text.trim(),
        'phone_number': phone.text.trim().isEmpty ? null : phone.text.trim(),
      });
    }
    first.dispose();
    last.dispose();
    about.dispose();
    phone.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final user = auth.user;
    final themeProvider = context.watch<ThemeProvider>();
    if (user == null) {
      return const Center(child: CircularProgressIndicator());
    }
    return Scaffold(
      appBar: AppBar(
        title: const Text('You'),
        actions: [
          IconButton(
            tooltip: 'Edit profile',
            onPressed: _editProfile,
            icon: const Icon(Icons.edit_outlined),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
        children: [
          Container(
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(
              gradient: CxgColors.gradient,
              borderRadius: BorderRadius.circular(26),
              boxShadow: [
                BoxShadow(
                  color: CxgColors.green900.withValues(alpha: 0.28),
                  blurRadius: 30,
                  offset: const Offset(0, 16),
                ),
              ],
            ),
            child: Column(
              children: [
                Row(
                  children: [
                    UserAvatar(src: user.avatar, name: user.displayName, size: 72),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            user.displayName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 21,
                              fontWeight: FontWeight.w900,
                              letterSpacing: -0.6,
                            ),
                          ),
                          Text(
                            '@${user.username}',
                            style: TextStyle(color: Colors.white.withValues(alpha: 0.72), fontSize: 13),
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 6,
                            children: [
                              _pill(user.roleLabel),
                              _pill(user.isOnline ? 'Online' : 'Offline'),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 18),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Row(
                    children: [
                      const BrandMark(size: 32),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          user.about.isEmpty ? 'Hey there! I am using ConnectXGEN.' : user.about,
                          style: const TextStyle(color: Colors.white, fontSize: 12.5),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          _InfoCard(children: [
            _InfoRow(icon: Icons.alternate_email_rounded, label: 'Email', value: user.email.isEmpty ? 'Not set' : user.email),
            _InfoRow(icon: Icons.phone_outlined, label: 'Phone', value: user.phoneNumber.isEmpty ? 'Not set' : user.phoneNumber),
            _InfoRow(
              icon: Icons.verified_user_outlined,
              label: 'Role',
              value: user.roleLabel,
            ),
            _InfoRow(
              icon: Icons.calendar_today_outlined,
              label: 'Joined',
              value: user.dateJoined == null ? 'Unknown' : DateFormat.yMMMMd().format(user.dateJoined!),
            ),
          ]),
          const SizedBox(height: 14),
          _InfoCard(children: [
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              secondary: Icon(themeProvider.isDark ? Icons.dark_mode_rounded : Icons.light_mode_rounded, color: CxgColors.green700),
              title: const Text('Dark mode', style: TextStyle(fontWeight: FontWeight.w700)),
              subtitle: Text(themeProvider.isDark ? 'Dark theme enabled' : 'Light theme enabled'),
              value: themeProvider.isDark,
              onChanged: (_) => themeProvider.toggle(),
            ),
            if (user.isAdmin)
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(Icons.admin_panel_settings_outlined, color: CxgColors.green700),
                title: const Text('Admin console', style: TextStyle(fontWeight: FontWeight.w700)),
                subtitle: const Text('Roles, accounts and audit trail'),
                trailing: const Icon(Icons.chevron_right_rounded),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const AdminScreen()),
                ),
              ),
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(Icons.info_outline_rounded, color: CxgColors.green700),
              title: const Text('About ConnectXGEN', style: TextStyle(fontWeight: FontWeight.w700)),
              subtitle: const Text('Version 2.0 · Green UI + RBAC'),
              onTap: () => showAboutDialog(
                context: context,
                applicationName: 'ConnectXGEN',
                applicationVersion: '2.0.0',
                applicationIcon: const BrandMark(size: 42),
              ),
            ),
          ]),
          const SizedBox(height: 14),
          _InfoCard(children: [
            Padding(
              padding: const EdgeInsets.only(bottom: 6),
              child: Row(
                children: [
                  const Icon(Icons.history_rounded, size: 18, color: CxgColors.green700),
                  const SizedBox(width: 8),
                  const Text('Account login activity', style: TextStyle(fontWeight: FontWeight.w800)),
                  const Spacer(),
                  if (_loadingActivity) const SizedBox(width: 14, height: 14, child: CircularProgressIndicator(strokeWidth: 1.8)),
                ],
              ),
            ),
            if (!_loadingActivity && _activity.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 8),
                child: Text('No login history recorded yet.', style: TextStyle(color: CxgColors.muted, fontSize: 12.5)),
              ),
            ..._activity.map((item) => Padding(
                  padding: const EdgeInsets.symmetric(vertical: 6),
                  child: Row(
                    children: [
                      Container(
                        width: 30,
                        height: 30,
                        decoration: BoxDecoration(
                          color: item.success ? CxgColors.green100 : const Color(0xFFFDECEC),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Icon(
                          item.action == 'logout' ? Icons.logout_rounded : Icons.login_rounded,
                          size: 15,
                          color: item.success ? CxgColors.green700 : Colors.red,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              item.action == 'logout' ? 'Signed out' : 'Signed in',
                              style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700),
                            ),
                            Text(
                              item.ipAddress.isEmpty ? 'Unknown IP' : item.ipAddress,
                              style: const TextStyle(fontSize: 10.5, color: CxgColors.muted),
                            ),
                          ],
                        ),
                      ),
                      Text(
                        item.createdAt == null ? '' : DateFormat.MMMd().add_jm().format(item.createdAt!),
                        style: const TextStyle(fontSize: 10.5, color: CxgColors.muted),
                      ),
                    ],
                  ),
                )),
          ]),
          const SizedBox(height: 22),
          OutlinedButton.icon(
            onPressed: _logout,
            style: OutlinedButton.styleFrom(
              foregroundColor: Colors.red.shade700,
              side: BorderSide(color: Colors.red.shade200),
              minimumSize: const Size.fromHeight(50),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            ),
            icon: const Icon(Icons.logout_rounded),
            label: const Text('Log out'),
          ),
        ],
      ),
    );
  }

  Widget _pill(String text) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.18),
        borderRadius: BorderRadius.circular(99),
      ),
      child: Text(
        text,
        style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800),
      ),
    );
  }
}

class _InfoCard extends StatelessWidget {
  const _InfoCard({required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
      decoration: BoxDecoration(
        color: Theme.of(context).cardTheme.color,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: Theme.of(context).dividerTheme.color ?? CxgColors.green100),
      ),
      child: Column(children: children),
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({required this.icon, required this.label, required this.value});

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 7),
      child: Row(
        children: [
          Icon(icon, size: 18, color: CxgColors.green700),
          const SizedBox(width: 12),
          Expanded(
            child: Text(label, style: const TextStyle(fontSize: 12.5, color: CxgColors.muted)),
          ),
          Text(value, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700)),
        ],
      ),
    );
  }
}
