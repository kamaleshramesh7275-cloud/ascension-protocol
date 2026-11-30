import 'dart:async';
import 'package:flutter/material.dart';
import '../theme/hunter_theme.dart';
import 'telemetry_service.dart';

/// Wraps loading states and asynchronous screens. If the child remains in a
/// loading state for longer than [timeoutDuration] (default 7 seconds),
/// it automatically reports a LOADING_STALL anomaly and displays a recovery button.
class StallDetectorWidget extends StatefulWidget {
  final bool isLoading;
  final String screenName;
  final Widget child;
  final VoidCallback? onRetry;
  final Duration timeoutDuration;

  const StallDetectorWidget({
    super.key,
    required this.isLoading,
    required this.screenName,
    required this.child,
    this.onRetry,
    this.timeoutDuration = const Duration(seconds: 7),
  });

  @override
  State<StallDetectorWidget> createState() => _StallDetectorWidgetState();
}

class _StallDetectorWidgetState extends State<StallDetectorWidget> {
  Timer? _stallTimer;
  bool _isStalled = false;

  @override
  void initState() {
    super.initState();
    _checkLoadingState();
  }

  @override
  void didUpdateWidget(covariant StallDetectorWidget oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.isLoading != widget.isLoading) {
      _checkLoadingState();
    }
  }

  void _checkLoadingState() {
    if (widget.isLoading) {
      _startStallTimer();
    } else {
      _cancelStallTimer();
      if (_isStalled) {
        setState(() {
          _isStalled = false;
        });
      }
    }
  }

  void _startStallTimer() {
    _stallTimer?.cancel();
    _stallTimer = Timer(widget.timeoutDuration, () {
      if (mounted && widget.isLoading) {
        setState(() {
          _isStalled = true;
        });

        TelemetryService.reportAnomaly(
          anomalyType: 'LOADING_STALL',
          severity: 'WARNING',
          screen: widget.screenName,
          message: 'UI loading screen exceeded ${widget.timeoutDuration.inSeconds}s threshold without completing.',
          details: {
            'thresholdSeconds': widget.timeoutDuration.inSeconds,
            'screen': widget.screenName,
          },
        );
      }
    });
  }

  void _cancelStallTimer() {
    _stallTimer?.cancel();
    _stallTimer = null;
  }

  @override
  void dispose() {
    _cancelStallTimer();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_isStalled && widget.isLoading) {
      return Center(
        child: Container(
          margin: const EdgeInsets.symmetric(horizontal: 24),
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: HunterTheme.surface,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: HunterTheme.gold.withOpacity(0.5)),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.wifi_off_rounded, color: HunterTheme.gold, size: 36),
              const SizedBox(height: 12),
              Text(
                'SYSTEM LINK STALLED',
                style: TextStyle(
                  color: HunterTheme.gold,
                  fontSize: 14,
                  fontWeight: FontWeight.bold,
                  letterSpacing: 1.2,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'Data stream from the Gate timed out while loading "${widget.screenName}". An automated diagnostic packet has been transmitted.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: HunterTheme.textMuted,
                  fontSize: 12,
                ),
              ),
              const SizedBox(height: 16),
              if (widget.onRetry != null)
                ElevatedButton.icon(
                  onPressed: () {
                    setState(() {
                      _isStalled = false;
                    });
                    _startStallTimer();
                    widget.onRetry!();
                  },
                  icon: const Icon(Icons.refresh_rounded, size: 16),
                  label: const Text('RE-ESTABLISH CONNECTION'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: HunterTheme.cyan,
                    foregroundColor: Colors.black,
                    textStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12),
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                  ),
                ),
            ],
          ),
        ),
      );
    }

    return widget.child;
  }
}
