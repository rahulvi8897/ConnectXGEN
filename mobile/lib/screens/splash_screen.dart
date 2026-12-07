import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/auth_provider.dart';
import '../theme.dart';
import '../widgets/brand_mark.dart';
import 'home_shell.dart';
import 'login_screen.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(vsync: this, duration: const Duration(seconds: 4))..repeat();
    _bootstrap();
  }

  Future<void> _bootstrap() async {
    final auth = context.read<AuthProvider>();
    await Future.wait([
      auth.bootstrap(),
      Future<void>.delayed(const Duration(milliseconds: 1800)),
    ]);
    if (!mounted) return;
    Navigator.of(context).pushReplacement(
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 450),
        pageBuilder: (_, animation, __) => FadeTransition(
          opacity: animation,
          child: auth.isAuthenticated ? const HomeShell() : const LoginScreen(),
        ),
      ),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: RadialGradient(
            center: Alignment(0.2, -0.25),
            radius: 1.25,
            colors: [Color(0xFF0F513D), Color(0xFF083A2C), Color(0xFF041A13)],
          ),
        ),
        child: Stack(
          children: [
            Positioned(
              top: 80,
              left: 40,
              child: _GlowDot(size: 12, delay: 0.0, controller: _controller),
            ),
            Positioned(
              top: 150,
              right: 56,
              child: _GlowDot(size: 18, delay: 0.25, controller: _controller),
            ),
            Positioned(
              bottom: 170,
              left: 70,
              child: _GlowDot(size: 16, delay: 0.5, controller: _controller),
            ),
            Positioned(
              bottom: 110,
              right: 84,
              child: _GlowDot(size: 9, delay: 0.75, controller: _controller),
            ),
            Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  SizedBox(
                    width: 280,
                    height: 280,
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        AnimatedBuilder(
                          animation: _controller,
                          builder: (context, child) {
                            final angle = _controller.value * math.pi * 2;
                            return Stack(
                              alignment: Alignment.center,
                              children: [
                                Transform.rotate(
                                  angle: angle,
                                  child: Container(
                                    width: 232,
                                    height: 232,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      border: Border.all(
                                        color: CxgColors.green300.withValues(alpha: 0.28),
                                      ),
                                    ),
                                  ),
                                ),
                                Transform.rotate(
                                  angle: -angle * 0.7,
                                  child: Container(
                                    width: 276,
                                    height: 276,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      border: Border.all(
                                        color: CxgColors.green500.withValues(alpha: 0.16),
                                        style: BorderStyle.solid,
                                      ),
                                    ),
                                  ),
                                ),
                                Container(
                                  width: 160,
                                  height: 160,
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    color: CxgColors.green500.withValues(alpha: 0.12),
                                    boxShadow: [
                                      BoxShadow(
                                        color: CxgColors.green500.withValues(alpha: 0.32),
                                        blurRadius: 70,
                                        spreadRadius: 14,
                                      ),
                                    ],
                                  ),
                                ),
                                Transform(
                                  alignment: Alignment.center,
                                  transform: Matrix4.identity()
                                    ..setEntry(3, 2, 0.0015)
                                    ..rotateY(angle)
                                    ..rotateX(math.sin(angle) * 0.16),
                                  child: const BrandMark(size: 148, glow: true),
                                ),
                              ],
                            );
                          },
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),
                  ShaderMask(
                    shaderCallback: (bounds) => const LinearGradient(
                      colors: [Colors.white, CxgColors.green300, Colors.white],
                    ).createShader(bounds),
                    child: const Text(
                      'ConnectXGEN',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 38,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -1.6,
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'PRIVATE. REAL-TIME. CONNECTED.',
                    style: TextStyle(
                      color: Color(0xFFA7F3D0),
                      fontSize: 10.5,
                      fontWeight: FontWeight.w700,
                      letterSpacing: 2.4,
                    ),
                  ),
                  const SizedBox(height: 38),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 8),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.07),
                      borderRadius: BorderRadius.circular(99),
                      border: Border.all(color: Colors.white.withValues(alpha: 0.10)),
                    ),
                    child: const Text(
                      'SECURE TEAM MESSAGING',
                      style: TextStyle(
                        color: Color(0xCCD1FAE5),
                        fontSize: 9.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 1.8,
                      ),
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
}

class _GlowDot extends StatelessWidget {
  const _GlowDot({required this.size, required this.delay, required this.controller});

  final double size;
  final double delay;
  final AnimationController controller;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: controller,
      builder: (context, child) {
        final value = (controller.value + delay) % 1.0;
        final dy = math.sin(value * math.pi * 2) * 16;
        return Transform.translate(
          offset: Offset(0, dy),
          child: Container(
            width: size,
            height: size,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: CxgColors.green300.withValues(alpha: 0.55),
              boxShadow: [
                BoxShadow(
                  color: CxgColors.green300.withValues(alpha: 0.5),
                  blurRadius: size * 2,
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
