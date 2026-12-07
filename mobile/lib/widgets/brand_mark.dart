import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import '../theme.dart';

class BrandMark extends StatelessWidget {
  const BrandMark({super.key, this.size = 64, this.glow = false});

  final double size;
  final bool glow;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(size * 0.29),
        gradient: CxgColors.gradient,
        border: Border.all(color: Colors.white.withValues(alpha: 0.24), width: 1.5),
        boxShadow: [
          if (glow)
            BoxShadow(
              color: CxgColors.green500.withValues(alpha: 0.50),
              blurRadius: size * 0.62,
              spreadRadius: size * 0.06,
            ),
          BoxShadow(
            color: CxgColors.green950.withValues(alpha: 0.35),
            blurRadius: size * 0.20,
            offset: Offset(0, size * 0.10),
          ),
        ],
      ),
      child: Stack(
        children: [
          Positioned(
            left: size * 0.10,
            top: size * 0.07,
            width: size * 0.58,
            height: size * 0.34,
            child: Container(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(size * 0.22),
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [
                    Colors.white.withValues(alpha: 0.34),
                    Colors.white.withValues(alpha: 0.0),
                  ],
                ),
              ),
            ),
          ),
          Positioned.fill(child: CustomPaint(painter: _BrandPainter())),
        ],
      ),
    );
  }
}

class _BrandPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    // Soft depth shadow under the speech bubble.
    canvas.drawOval(
      Rect.fromCenter(center: Offset(w * 0.50, h * 0.70), width: w * 0.62, height: h * 0.18),
      Paint()
        ..color = CxgColors.green950.withValues(alpha: 0.28)
        ..maskFilter = MaskFilter.blur(BlurStyle.normal, w * 0.06),
    );

    final bubbleRect = Rect.fromLTWH(w * 0.19, h * 0.21, w * 0.62, h * 0.49);
    final bubble = RRect.fromRectAndRadius(bubbleRect, Radius.circular(w * 0.14));
    final bubblePaint = Paint()
      ..shader = ui.Gradient.linear(
        Offset(w * 0.25, h * 0.20),
        Offset(w * 0.75, h * 0.72),
        [Colors.white, const Color(0xFFE8FBF3)],
      );
    canvas.drawRRect(bubble, bubblePaint);

    final tail = Path()
      ..moveTo(w * 0.47, h * 0.68)
      ..lineTo(w * 0.40, h * 0.81)
      ..lineTo(w * 0.57, h * 0.70)
      ..close();
    canvas.drawPath(tail, bubblePaint);

    // Glass highlight along the top of the bubble.
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(w * 0.24, h * 0.24, w * 0.52, h * 0.20),
        Radius.circular(w * 0.10),
      ),
      Paint()..color = Colors.white.withValues(alpha: 0.42),
    );

    final stroke = Paint()
      ..color = CxgColors.green700
      ..strokeWidth = w * 0.055
      ..strokeCap = StrokeCap.round
      ..style = PaintingStyle.stroke;
    canvas.drawLine(Offset(w * 0.40, h * 0.37), Offset(w * 0.60, h * 0.56), stroke);
    canvas.drawLine(Offset(w * 0.60, h * 0.37), Offset(w * 0.40, h * 0.56), stroke);

    final dot = Paint()..color = CxgColors.green700;
    for (final point in [
      Offset(w * 0.40, h * 0.37),
      Offset(w * 0.60, h * 0.37),
      Offset(w * 0.40, h * 0.56),
      Offset(w * 0.60, h * 0.56),
    ]) {
      canvas.drawCircle(point, w * 0.027, dot);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class BrandWordmark extends StatelessWidget {
  const BrandWordmark({super.key, this.size = 22, this.color = CxgColors.ink});

  final double size;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Text.rich(
      TextSpan(
        children: [
          TextSpan(text: 'Connect', style: TextStyle(color: color)),
          TextSpan(text: 'XGEN', style: TextStyle(color: CxgColors.green500)),
        ],
      ),
      style: TextStyle(
        fontSize: size,
        fontWeight: FontWeight.w900,
        letterSpacing: -0.8,
      ),
    );
  }
}
