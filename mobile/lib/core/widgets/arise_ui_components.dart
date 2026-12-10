import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../theme/hunter_theme.dart';

/// High-contrast pill CTA matching Arise's clean white / sky-cyan button style.
class HunterPillButton extends StatelessWidget {
  final String label;
  final VoidCallback? onPressed;
  final bool isLoading;
  final bool isCyanGradient;
  final Widget? leadingIcon;
  final double height;

  const HunterPillButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.isLoading = false,
    this.isCyanGradient = false,
    this.leadingIcon,
    this.height = 56,
  });

  @override
  Widget build(BuildContext context) {
    final disabled = onPressed == null || isLoading;
    return SizedBox(
      width: double.infinity,
      height: height,
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(999),
          color: isCyanGradient
              ? null
              : (disabled ? Colors.white.withValues(alpha: 0.35) : Colors.white),
          gradient: isCyanGradient
              ? LinearGradient(
                  colors: disabled
                      ? [
                          HunterTheme.cyan.withValues(alpha: 0.4),
                          const Color(0xFF0EA5E9).withValues(alpha: 0.4),
                        ]
                      : [
                          HunterTheme.cyan,
                          const Color(0xFF0EA5E9),
                        ],
                )
              : null,
          boxShadow: !disabled && isCyanGradient
              ? [
                  BoxShadow(
                    color: HunterTheme.cyan.withValues(alpha: 0.35),
                    blurRadius: 18,
                    offset: const Offset(0, 6),
                  ),
                ]
              : null,
        ),
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            borderRadius: BorderRadius.circular(999),
            onTap: disabled
                ? null
                : () {
                    HapticFeedback.lightImpact();
                    onPressed!();
                  },
            child: Center(
              child: isLoading
                  ? SizedBox(
                      width: 22,
                      height: 22,
                      child: CircularProgressIndicator(
                        strokeWidth: 2.5,
                        color: isCyanGradient ? Colors.white : HunterTheme.abyss,
                      ),
                    )
                  : Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (leadingIcon != null) ...[
                          leadingIcon!,
                          const SizedBox(width: 10),
                        ],
                        Text(
                          label,
                          style: TextStyle(
                            color: isCyanGradient
                                ? Colors.white
                                : const Color(0xFF050B14),
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.2,
                          ),
                        ),
                      ],
                    ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Clean #0B1422 dark-navy option card with crisp 1px #182942 border.
class HunterOptionCard extends StatelessWidget {
  final String title;
  final String? subtitle;
  final bool selected;
  final VoidCallback onTap;
  final Widget? trailing;
  final bool showRadioIndicator;

  const HunterOptionCard({
    super.key,
    required this.title,
    this.subtitle,
    required this.selected,
    required this.onTap,
    this.trailing,
    this.showRadioIndicator = false,
  });

  @override
  Widget build(BuildContext context) {
    final borderColor = selected
        ? HunterTheme.cyan
        : HunterTheme.cardBorder;
    final bgColor = selected
        ? HunterTheme.cyan.withValues(alpha: 0.12)
        : HunterTheme.surface;

    return AnimatedContainer(
      duration: const Duration(milliseconds: 180),
      curve: Curves.easeOut,
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: borderColor,
          width: selected ? 1.5 : 1.0,
        ),
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: () {
            HapticFeedback.selectionClick();
            onTap();
          },
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 16),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: TextStyle(
                          color: HunterTheme.textPrimary,
                          fontSize: 16,
                          fontWeight:
                              selected ? FontWeight.w700 : FontWeight.w500,
                        ),
                      ),
                      if (subtitle != null && subtitle!.isNotEmpty) ...[
                        const SizedBox(height: 4),
                        Text(
                          subtitle!,
                          style: TextStyle(
                            color: HunterTheme.textMuted,
                            fontSize: 13,
                            height: 1.35,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                if (trailing != null) ...[
                  const SizedBox(width: 12),
                  trailing!,
                ] else if (showRadioIndicator) ...[
                  const SizedBox(width: 12),
                  Container(
                    width: 22,
                    height: 22,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: selected ? HunterTheme.cyan : Colors.transparent,
                      border: Border.all(
                        color: selected
                            ? HunterTheme.cyan
                            : HunterTheme.textMuted.withValues(alpha: 0.45),
                        width: 1.5,
                      ),
                    ),
                    child: selected
                        ? const Icon(Icons.check, size: 14, color: Color(0xFF050B14))
                        : null,
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Top back arrow + thin glowing cyan progress bar used across onboarding steps.
class OnboardingProgressHeader extends StatelessWidget {
  final double progress;
  final VoidCallback? onBack;

  const OnboardingProgressHeader({
    super.key,
    required this.progress,
    this.onBack,
  });

  @override
  Widget build(BuildContext context) {
    final clamped = progress.clamp(0.0, 1.0);
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 8, 20, 8),
      child: Row(
        children: [
          if (onBack != null)
            IconButton(
              onPressed: () {
                HapticFeedback.lightImpact();
                onBack!();
              },
              icon: const Icon(Icons.arrow_back, color: Colors.white, size: 22),
            )
          else
            const SizedBox(width: 12),
          Expanded(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(999),
              child: SizedBox(
                height: 5,
                child: Stack(
                  children: [
                    Container(color: HunterTheme.surfaceLight),
                    FractionallySizedBox(
                      widthFactor: clamped,
                      child: Container(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: [
                              const Color(0xFF0EA5E9),
                              HunterTheme.cyanLight,
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Tap-and-hold Cartenon Oath fingerprint button with progress ring & haptics.
class TapAndHoldOathButton extends StatefulWidget {
  final VoidCallback onCompleted;
  final Duration holdDuration;
  final String label;

  const TapAndHoldOathButton({
    super.key,
    required this.onCompleted,
    this.holdDuration = const Duration(milliseconds: 2000),
    this.label = 'Tap and hold to lock in',
  });

  @override
  State<TapAndHoldOathButton> createState() => _TapAndHoldOathButtonState();
}

class _TapAndHoldOathButtonState extends State<TapAndHoldOathButton>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  Timer? _hapticTimer;
  bool _completed = false;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: widget.holdDuration,
    )..addStatusListener((status) {
        if (status == AnimationStatus.completed && !_completed) {
          _completed = true;
          _stopHaptics();
          HapticFeedback.heavyImpact();
          widget.onCompleted();
          Future.delayed(const Duration(seconds: 2), () {
            if (mounted) {
              _completed = false;
              _controller.reset();
            }
          });
        }
      });
  }

  void _startHold() {
    if (_completed) return;
    HapticFeedback.mediumImpact();
    _controller.forward();
    _hapticTimer?.cancel();
    _hapticTimer = Timer.periodic(const Duration(milliseconds: 220), (_) {
      if (!_completed && mounted) {
        HapticFeedback.selectionClick();
      }
    });
  }

  void _cancelHold() {
    if (_completed) return;
    _stopHaptics();
    _controller.reverse();
  }

  void _stopHaptics() {
    _hapticTimer?.cancel();
    _hapticTimer = null;
  }

  @override
  void dispose() {
    _stopHaptics();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        GestureDetector(
          onTapDown: (_) => _startHold(),
          onTapUp: (_) => _cancelHold(),
          onTapCancel: _cancelHold,
          child: AnimatedBuilder(
            animation: _controller,
            builder: (context, _) {
              final value = _controller.value;
              return Container(
                width: 96,
                height: 96,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: HunterTheme.surface.withValues(alpha: 0.85),
                  boxShadow: [
                    BoxShadow(
                      color: HunterTheme.cyan
                          .withValues(alpha: 0.15 + (value * 0.45)),
                      blurRadius: 16 + (value * 24),
                      spreadRadius: value * 4,
                    ),
                  ],
                ),
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    SizedBox(
                      width: 88,
                      height: 88,
                      child: CircularProgressIndicator(
                        value: value == 0 ? 1.0 : value,
                        strokeWidth: value == 0 ? 1.5 : 4.5,
                        color: value == 0
                            ? HunterTheme.cardBorder
                            : HunterTheme.cyanLight,
                        backgroundColor: HunterTheme.surfaceLight,
                      ),
                    ),
                    Icon(
                      Icons.fingerprint,
                      size: 46,
                      color: Color.lerp(
                        Colors.white70,
                        HunterTheme.cyanLight,
                        value,
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
        ),
        const SizedBox(height: 12),
        Text(
          widget.label,
          style: TextStyle(
            color: HunterTheme.textMuted,
            fontSize: 13,
            fontWeight: FontWeight.w500,
          ),
        ),
      ],
    );
  }
}
