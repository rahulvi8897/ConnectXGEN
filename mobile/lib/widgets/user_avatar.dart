import 'package:flutter/material.dart';

import '../theme.dart';

class UserAvatar extends StatelessWidget {
  const UserAvatar({
    super.key,
    this.src,
    this.name = '',
    this.size = 46,
    this.isOnline = false,
  });

  final String? src;
  final String name;
  final double size;
  final bool isOnline;

  String get _initials {
    final parts = name.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty).take(2);
    return parts.map((p) => p[0].toUpperCase()).join();
  }

  @override
  Widget build(BuildContext context) {
    final avatar = ClipOval(
      child: Container(
        width: size,
        height: size,
        decoration: const BoxDecoration(gradient: CxgColors.gradient),
        child: (src != null && src!.isNotEmpty)
            ? Image.network(
                src!,
                fit: BoxFit.cover,
                errorBuilder: (_, __, ___) => _initialsView(),
              )
            : _initialsView(),
      ),
    );

    return SizedBox(
      width: size,
      height: size,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Container(
            padding: const EdgeInsets.all(1.5),
            decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle),
            child: avatar,
          ),
          if (isOnline)
            Positioned(
              right: 0,
              bottom: 0,
              child: Container(
                width: size * 0.24,
                height: size * 0.24,
                decoration: BoxDecoration(
                  color: CxgColors.green500,
                  shape: BoxShape.circle,
                  border: Border.all(color: Colors.white, width: 2),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _initialsView() {
    return Center(
      child: Text(
        _initials.isEmpty ? '?' : _initials,
        style: TextStyle(
          color: Colors.white,
          fontSize: size * 0.34,
          fontWeight: FontWeight.w800,
        ),
      ),
    );
  }
}
