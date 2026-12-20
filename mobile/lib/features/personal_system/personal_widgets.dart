import 'dart:math' as math;
import 'package:flutter/material.dart';

/// 7-Stat RPG Spider / Polygon Radar Chart
class SevenStatRadarChart extends StatelessWidget {
  final Map<String, int> stats;
  final Color accentColor;
  final Color gridColor;
  final Color textColor;

  const SevenStatRadarChart({
    super.key,
    required this.stats,
    required this.accentColor,
    required this.gridColor,
    required this.textColor,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 210,
      width: double.infinity,
      child: CustomPaint(
        painter: _RadarPainter(
          stats: stats,
          accentColor: accentColor,
          gridColor: gridColor,
          textColor: textColor,
        ),
      ),
    );
  }
}

class _RadarPainter extends CustomPainter {
  final Map<String, int> stats;
  final Color accentColor;
  final Color gridColor;
  final Color textColor;

  _RadarPainter({
    required this.stats,
    required this.accentColor,
    required this.gridColor,
    required this.textColor,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final entries = stats.entries.toList();
    if (entries.length < 3) return;
    final n = entries.length;
    final center = Offset(size.width / 2, size.height / 2 + 2);
    final radius = math.min(size.width, size.height) * 0.34;
    final angleStep = (2 * math.pi) / n;

    final webPaint = Paint()
      ..color = gridColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.0;

    // 4 concentric rings
    for (var ring = 1; ring <= 4; ring++) {
      final r = radius * (ring / 4);
      final path = Path();
      for (var i = 0; i < n; i++) {
        final a = -math.pi / 2 + i * angleStep;
        final pt = Offset(center.dx + r * math.cos(a), center.dy + r * math.sin(a));
        if (i == 0) {
          path.moveTo(pt.dx, pt.dy);
        } else {
          path.lineTo(pt.dx, pt.dy);
        }
      }
      path.close();
      canvas.drawPath(path, webPaint);
    }

    // Spokes + labels
    for (var i = 0; i < n; i++) {
      final a = -math.pi / 2 + i * angleStep;
      final end = Offset(center.dx + radius * math.cos(a), center.dy + radius * math.sin(a));
      canvas.drawLine(center, end, webPaint);

      final labelR = radius + 20;
      final lx = center.dx + labelR * math.cos(a);
      final ly = center.dy + labelR * math.sin(a);
      final tp = TextPainter(
        text: TextSpan(
          text: '${entries[i].key} ${entries[i].value}',
          style: TextStyle(color: textColor, fontSize: 10.5, fontWeight: FontWeight.w800),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset(lx - tp.width / 2, ly - tp.height / 2));
    }

    // Data polygon
    final dataPath = Path();
    final pts = <Offset>[];
    for (var i = 0; i < n; i++) {
      final a = -math.pi / 2 + i * angleStep;
      final val = (entries[i].value.clamp(8, 100)) / 100.0;
      final pt = Offset(center.dx + radius * val * math.cos(a), center.dy + radius * val * math.sin(a));
      pts.add(pt);
      if (i == 0) {
        dataPath.moveTo(pt.dx, pt.dy);
      } else {
        dataPath.lineTo(pt.dx, pt.dy);
      }
    }
    dataPath.close();

    canvas.drawPath(
      dataPath,
      Paint()
        ..color = accentColor.withValues(alpha: 0.28)
        ..style = PaintingStyle.fill,
    );
    canvas.drawPath(
      dataPath,
      Paint()
        ..color = accentColor
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.2,
    );
    final dotPaint = Paint()..color = accentColor;
    for (final pt in pts) {
      canvas.drawCircle(pt, 3.6, dotPaint);
    }
  }

  @override
  bool shouldRepaint(covariant _RadarPainter old) =>
      old.stats != stats || old.accentColor != accentColor;
}

/// Circular Radial Ring Gauge (for Daily 4-Ring Analytics & Pro Workout Timer)
class CircularRingGauge extends StatelessWidget {
  final double progress;
  final double size;
  final double strokeWidth;
  final Color color;
  final Color trackColor;
  final Widget child;

  const CircularRingGauge({
    super.key,
    required this.progress,
    required this.size,
    required this.strokeWidth,
    required this.color,
    required this.trackColor,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: Stack(
        alignment: Alignment.center,
        children: [
          CustomPaint(
            size: Size(size, size),
            painter: _RingPainter(
              progress: progress.clamp(0.0, 1.0),
              strokeWidth: strokeWidth,
              color: color,
              trackColor: trackColor,
            ),
          ),
          child,
        ],
      ),
    );
  }
}

class _RingPainter extends CustomPainter {
  final double progress;
  final double strokeWidth;
  final Color color;
  final Color trackColor;

  _RingPainter({
    required this.progress,
    required this.strokeWidth,
    required this.color,
    required this.trackColor,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final r = (math.min(size.width, size.height) - strokeWidth) / 2;
    canvas.drawCircle(
      center,
      r,
      Paint()
        ..color = trackColor
        ..style = PaintingStyle.stroke
        ..strokeWidth = strokeWidth,
    );
    if (progress > 0) {
      canvas.drawArc(
        Rect.fromCircle(center: center, radius: r),
        -math.pi / 2,
        2 * math.pi * progress,
        false,
        Paint()
          ..color = color
          ..style = PaintingStyle.stroke
          ..strokeWidth = strokeWidth
          ..strokeCap = StrokeCap.round,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _RingPainter old) =>
      old.progress != progress || old.color != color;
}

/// 7-Day Day-Score Vertical Bar Chart
class DayScoreBarChart extends StatelessWidget {
  final List<int> scores;
  final Color barColor;
  final Color trackColor;
  final Color textColor;

  const DayScoreBarChart({
    super.key,
    required this.scores,
    required this.barColor,
    required this.trackColor,
    required this.textColor,
  });

  @override
  Widget build(BuildContext context) {
    final padded = List<int>.filled(7, 0);
    for (var i = 0; i < math.min(7, scores.length); i++) {
      padded[6 - i] = scores[i].clamp(0, 100);
    }
    return SizedBox(
      height: 82,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: List.generate(7, (idx) {
          final v = padded[idx];
          return Expanded(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  Text(v == 0 ? '-' : '$v', style: TextStyle(color: textColor, fontSize: 9.5, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 4),
                  Container(
                    height: 46,
                    width: double.infinity,
                    alignment: Alignment.bottomCenter,
                    decoration: BoxDecoration(color: trackColor, borderRadius: BorderRadius.circular(5)),
                    child: FractionallySizedBox(
                      heightFactor: (v / 100.0).clamp(0.06, 1.0),
                      child: Container(
                        decoration: BoxDecoration(
                          color: v == 0 ? trackColor : barColor,
                          borderRadius: BorderRadius.circular(5),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text('D${idx + 1}', style: TextStyle(color: textColor.withValues(alpha: 0.7), fontSize: 9)),
                ],
              ),
            ),
          );
        }),
      ),
    );
  }
}
