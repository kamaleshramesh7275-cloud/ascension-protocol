import 'package:flutter/material.dart';
import '../theme/hunter_theme.dart';

/// Subtle Solo Leveling System container used selectively on hero/status panels.
/// Renders a layered dark-glass gradient, 4-corner targeting brackets, and optional [ TAG ] pill.
class SystemPanel extends StatelessWidget {
  final Widget child;
  final String? tag;
  final Color? accentColor;
  final EdgeInsetsGeometry padding;
  final EdgeInsetsGeometry? margin;
  final bool isHero;

  const SystemPanel({
    super.key,
    required this.child,
    this.tag,
    this.accentColor,
    this.padding = const EdgeInsets.all(16),
    this.margin,
    this.isHero = false,
  });

  @override
  Widget build(BuildContext context) {
    final effectiveAccent = accentColor ?? HunterTheme.cyan;
    return Container(
      margin: margin,
      decoration: BoxDecoration(
        color: isHero ? const Color(0xFF08101C) : HunterTheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isHero
              ? effectiveAccent.withValues(alpha: 0.55)
              : HunterTheme.cardBorder,
          width: isHero ? 1.2 : 1.0,
        ),
        boxShadow: isHero
            ? [
                BoxShadow(
                  color: effectiveAccent.withValues(alpha: 0.14),
                  blurRadius: 20,
                  offset: const Offset(0, 6),
                ),
              ]
            : null,
      ),
      child: isHero
          ? CustomPaint(
              painter: _CornerBracketsPainter(color: effectiveAccent),
              child: _buildBody(effectiveAccent),
            )
          : _buildBody(effectiveAccent),
    );
  }

  Widget _buildBody(Color effectiveAccent) {
    return Padding(
      padding: padding,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          if (tag != null && tag!.isNotEmpty) ...[
            Text(
              tag!,
              style: TextStyle(
                color: effectiveAccent,
                fontSize: 10.5,
                fontWeight: FontWeight.w800,
                letterSpacing: 1.4,
              ),
            ),
            const SizedBox(height: 10),
          ],
          child,
        ],
      ),
    );
  }
}

class _CornerBracketsPainter extends CustomPainter {
  final Color color;
  const _CornerBracketsPainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color.withValues(alpha: 0.85)
      ..strokeWidth = 2.0
      ..style = PaintingStyle.stroke;

    const len = 10.0;
    const inset = 1.0;
    final w = size.width;
    final h = size.height;

    // Top-left
    canvas.drawPath(
      Path()
        ..moveTo(inset, inset + len)
        ..lineTo(inset, inset)
        ..lineTo(inset + len, inset),
      paint,
    );
    // Top-right
    canvas.drawPath(
      Path()
        ..moveTo(w - inset - len, inset)
        ..lineTo(w - inset, inset)
        ..lineTo(w - inset, inset + len),
      paint,
    );
    // Bottom-left
    canvas.drawPath(
      Path()
        ..moveTo(inset, h - inset - len)
        ..lineTo(inset, h - inset)
        ..lineTo(inset + len, h - inset),
      paint,
    );
    // Bottom-right
    canvas.drawPath(
      Path()
        ..moveTo(w - inset - len, h - inset)
        ..lineTo(w - inset, h - inset)
        ..lineTo(w - inset, h - inset - len),
      paint,
    );
  }

  @override
  bool shouldRepaint(covariant _CornerBracketsPainter oldDelegate) =>
      oldDelegate.color != color;
}

/// Compact Solo Leveling Rank Diamond badge (D, C, B, A, S).
class RankDiamondBadge extends StatelessWidget {
  final String tier;
  final double size;

  const RankDiamondBadge({super.key, required this.tier, this.size = 38});

  Color _tierColor(String t) {
    switch (t.toUpperCase()) {
      case 'S':
        return HunterTheme.gold;
      case 'A':
        return HunterTheme.purple;
      case 'B':
        return HunterTheme.cyan;
      case 'C':
        return HunterTheme.emeraldLight;
      default:
        return HunterTheme.cyanLight;
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = _tierColor(tier);
    return Semantics(
      label: 'Rank $tier Hunter',
      child: SizedBox(
        width: size,
        height: size,
        child: Stack(
          alignment: Alignment.center,
          children: [
            Transform.rotate(
              angle: 0.785398, // 45 degrees
              child: Container(
                width: size * 0.72,
                height: size * 0.72,
                decoration: BoxDecoration(
                  color: c.withValues(alpha: 0.16),
                  borderRadius: BorderRadius.circular(6),
                  border: Border.all(color: c, width: 1.5),
                ),
              ),
            ),
            Text(
              tier.toUpperCase(),
              style: TextStyle(
                color: c,
                fontWeight: FontWeight.w900,
                fontSize: size * 0.42,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
