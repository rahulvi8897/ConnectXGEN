import 'dart:async';

import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';

import '../models/models.dart';
import '../providers/chat_provider.dart';
import '../theme.dart';
import '../widgets/user_avatar.dart';

class StatusViewerScreen extends StatefulWidget {
  const StatusViewerScreen({super.key, required this.items, this.initialIndex = 0});

  final List<StatusItem> items;
  final int initialIndex;

  @override
  State<StatusViewerScreen> createState() => _StatusViewerScreenState();
}

class _StatusViewerScreenState extends State<StatusViewerScreen> {
  late final PageController _controller;
  late int _index;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _index = widget.initialIndex;
    _controller = PageController(initialPage: _index);
    _start();
  }

  void _start() {
    _timer?.cancel();
    _markViewed();
    _timer = Timer(const Duration(seconds: 6), _next);
  }

  void _markViewed() {
    final item = widget.items[_index];
    if (!item.viewedByMe) {
      context.read<ChatProvider>().markStatusViewed(item.id).catchError((_) {});
    }
  }

  void _next() {
    if (_index >= widget.items.length - 1) {
      Navigator.of(context).pop();
      return;
    }
    _controller.nextPage(duration: const Duration(milliseconds: 240), curve: Curves.easeOut);
  }

  @override
  void dispose() {
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final item = widget.items[_index];
    return Scaffold(
      backgroundColor: Colors.black,
      body: GestureDetector(
        onTapUp: (details) {
          if (details.localPosition.dx > MediaQuery.sizeOf(context).width / 2) {
            _next();
          } else if (_index > 0) {
            _controller.previousPage(duration: const Duration(milliseconds: 240), curve: Curves.easeOut);
          }
        },
        child: Stack(
          children: [
            PageView.builder(
              controller: _controller,
              itemCount: widget.items.length,
              onPageChanged: (value) {
                setState(() => _index = value);
                _start();
              },
              itemBuilder: (context, index) {
                final current = widget.items[index];
                if (current.statusType == 'image' && current.image != null) {
                  return Image.network(current.image!, fit: BoxFit.contain);
                }
                return Container(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: [_parseColor(current.backgroundColor), Colors.black],
                    ),
                  ),
                  padding: const EdgeInsets.all(30),
                  child: Center(
                    child: Text(
                      current.text,
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 28,
                        height: 1.35,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                );
              },
            ),
            SafeArea(
              child: Column(
                children: [
                  Padding(
                    padding: const EdgeInsets.fromLTRB(12, 10, 12, 0),
                    child: Row(
                      children: [
                        Expanded(
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(99),
                            child: LinearProgressIndicator(
                              value: (_index + 1) / widget.items.length,
                              minHeight: 3,
                              backgroundColor: Colors.white24,
                              valueColor: const AlwaysStoppedAnimation(CxgColors.green300),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        IconButton(
                          onPressed: () => Navigator.of(context).pop(),
                          icon: const Icon(Icons.close_rounded, color: Colors.white),
                        ),
                      ],
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    child: Row(
                      children: [
                        UserAvatar(src: item.user.avatar, name: item.user.displayName, size: 40),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                item.user.displayName,
                                style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800),
                              ),
                              Text(
                                item.createdAt == null ? '' : DateFormat.jm().format(item.createdAt!),
                                style: const TextStyle(color: Colors.white70, fontSize: 11),
                              ),
                            ],
                          ),
                        ),
                        if (item.user.id == context.read<ChatProvider>().currentUserId)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                            decoration: BoxDecoration(
                              color: Colors.white24,
                              borderRadius: BorderRadius.circular(99),
                            ),
                            child: Text(
                              '${item.viewCount} views',
                              style: const TextStyle(color: Colors.white, fontSize: 10.5),
                            ),
                          ),
                      ],
                    ),
                  ),
                  const Spacer(),
                  Padding(
                    padding: const EdgeInsets.only(bottom: 26),
                    child: Text(
                      'Tap right to continue · left to go back',
                      style: TextStyle(fontSize: 11, color: Colors.white.withValues(alpha: 0.55)),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Color _parseColor(String value) {
    final hex = value.replaceAll('#', '');
    final parsed = int.tryParse(hex, radix: 16);
    if (parsed == null) return CxgColors.green700;
    return Color(0xFF000000 | parsed);
  }
}
