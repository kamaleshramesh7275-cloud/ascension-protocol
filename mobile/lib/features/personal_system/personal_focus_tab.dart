import 'dart:async';
import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/services/system_audio_service.dart';
import '../../core/theme/hunter_theme.dart';
import 'personal_system_provider.dart';

class PersonalFocusTab extends ConsumerStatefulWidget {
  const PersonalFocusTab({super.key});

  @override
  ConsumerState<PersonalFocusTab> createState() => _PersonalFocusTabState();
}

class _PersonalFocusTabState extends ConsumerState<PersonalFocusTab> with WidgetsBindingObserver {
  static const List<String> _subjects = [
    'Maths',
    'Science',
    'English',
    'Coding',
    'Homework',
    'Exam Prep',
  ];

  String _subject = 'Maths';
  int _selectedMinutes = 25;
  int _remainingSeconds = 25 * 60;
  bool _isRunning = false;
  int _breachCount = 0;
  bool _ambientEnabled = false;
  Timer? _timer;
  final TextEditingController _goalCtrl = TextEditingController();
  final AudioPlayer _ambientPlayer = AudioPlayer();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (_isRunning && state == AppLifecycleState.paused) {
      unawaited(SystemAudioService.playCue(
        SystemSfxCue.breachGlitch,
        haptic: SystemHapticPattern.criticalWarning,
      ));
      if (mounted) {
        setState(() => _breachCount++);
      }
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _timer?.cancel();
    _ambientPlayer.dispose();
    _goalCtrl.dispose();
    super.dispose();
  }

  void _selectPreset(int mins) {
    HapticFeedback.selectionClick();
    _timer?.cancel();
    setState(() {
      _isRunning = false;
      _selectedMinutes = mins;
      _remainingSeconds = mins * 60;
      _breachCount = 0;
    });
  }

  Future<void> _toggleAmbient() async {
    HapticFeedback.selectionClick();
    if (_ambientEnabled) {
      await _ambientPlayer.stop();
      if (mounted) setState(() => _ambientEnabled = false);
    } else {
      try {
        await _ambientPlayer.setReleaseMode(ReleaseMode.loop);
        await _ambientPlayer.setVolume(0.18);
        await _ambientPlayer.play(AssetSource('sfx/arise_rumble.wav'));
        if (mounted) setState(() => _ambientEnabled = true);
      } catch (_) {}
    }
  }

  void _toggleTimer() {
    HapticFeedback.heavyImpact();
    if (_isRunning) {
      _timer?.cancel();
      setState(() => _isRunning = false);
    } else {
      setState(() => _isRunning = true);
      _timer = Timer.periodic(const Duration(seconds: 1), (t) {
        if (!mounted) {
          t.cancel();
          return;
        }
        if (_remainingSeconds <= 1) {
          t.cancel();
          setState(() {
            _isRunning = false;
            _remainingSeconds = 0;
          });
          _onSprintFinished(_selectedMinutes);
        } else {
          setState(() => _remainingSeconds--);
        }
      });
    }
  }

  void _finishEarly() {
    _timer?.cancel();
    final elapsedMins = ((_selectedMinutes * 60 - _remainingSeconds) / 60).floor();
    setState(() => _isRunning = false);
    if (elapsedMins < 1) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: HunterTheme.surface,
          content: Text('Complete at least 1 minute to claim Study XP!', style: TextStyle(color: HunterTheme.gold)),
        ),
      );
      return;
    }
    _onSprintFinished(elapsedMins);
  }

  Future<void> _onSprintFinished(int completedMinutes) async {
    if (_ambientEnabled) {
      await _ambientPlayer.stop();
      if (mounted) setState(() => _ambientEnabled = false);
    }
    unawaited(SystemAudioService.playCue(
      SystemSfxCue.levelUp,
      haptic: SystemHapticPattern.victoryBurst,
    ));
    if (!mounted) return;

    final noteCtrl = TextEditingController(text: _goalCtrl.text.trim());
    final saved = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        backgroundColor: HunterTheme.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: BorderSide(color: _breachCount == 0 ? HunterTheme.emerald : HunterTheme.gold),
        ),
        title: Text(
          _breachCount == 0 ? 'CLEAN STUDY SPRINT!' : 'STUDY SPRINT COMPLETE',
          style: TextStyle(
            color: _breachCount == 0 ? HunterTheme.emerald : HunterTheme.gold,
            fontWeight: FontWeight.w900,
            fontSize: 16,
          ),
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Subject: $_subject · ${completedMinutes}m · $_breachCount Breaches',
              style: TextStyle(color: HunterTheme.textMuted, fontSize: 13),
            ),
            const SizedBox(height: 6),
            Text(
              'Reward: +${completedMinutes * 2 + (_breachCount == 0 ? 15 : 0)} XP & +${(completedMinutes / 2).floor().clamp(1, 60)}m Guilt-Free Break',
              style: TextStyle(color: HunterTheme.cyanLight, fontWeight: FontWeight.w700, fontSize: 13),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: noteCtrl,
              style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13),
              decoration: InputDecoration(
                labelText: 'What did you finish?',
                hintText: 'e.g. Solved 15 Maths problems',
                labelStyle: TextStyle(color: HunterTheme.textMuted),
                hintStyle: TextStyle(color: HunterTheme.textMuted),
                filled: true,
                fillColor: HunterTheme.abyss,
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
              ),
            ),
          ],
        ),
        actions: [
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: HunterTheme.emerald,
              foregroundColor: Colors.black,
            ),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Claim Study XP', style: TextStyle(fontWeight: FontWeight.w800)),
          ),
        ],
      ),
    );

    if (saved == true && mounted) {
      final xp = await ref.read(personalSystemProvider.notifier).logFocusSession(
            subject: _subject,
            minutes: completedMinutes,
            breaches: _breachCount,
            deliverableNote: noteCtrl.text,
          );
      setState(() {
        _remainingSeconds = _selectedMinutes * 60;
        _breachCount = 0;
        _goalCtrl.clear();
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: HunterTheme.surface,
            content: Text('+$xp XP & +${(completedMinutes / 2).floor().clamp(1, 60)}m Leisure Credit added!',
                style: TextStyle(color: HunterTheme.emerald, fontWeight: FontWeight.w700)),
          ),
        );
      }
    }
  }

  String _fmt(int sec) {
    final m = (sec ~/ 60).toString().padLeft(2, '0');
    final s = (sec % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  @override
  Widget build(BuildContext context) {
    final ps = ref.watch(personalSystemProvider);
    final totalSec = _selectedMinutes * 60;
    final progress = totalSec > 0 ? (_remainingSeconds / totalSec).clamp(0.0, 1.0) : 0.0;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
      children: [
        // 1. Student Focus Hero + Sovereign Leisure Vault
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [
                HunterTheme.cyan.withValues(alpha: 0.20),
                HunterTheme.surface,
              ],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: HunterTheme.cyan.withValues(alpha: 0.45)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('STUDENT FOCUS SANCTUM',
                      style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11.5, fontWeight: FontWeight.w800, letterSpacing: 1.0)),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: HunterTheme.emerald.withValues(alpha: 0.16),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text('${ps.zeroBreachSessions} Clean Sprints',
                        style: TextStyle(color: HunterTheme.emerald, fontSize: 11, fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text('Deep Study · Anti-Distraction',
                  style: TextStyle(color: HunterTheme.textPrimary, fontSize: 19, fontWeight: FontWeight.w800)),
              const SizedBox(height: 4),
              Text('Earn 1 min guilt-free gaming/break for every 2 min of focused study.',
                  style: TextStyle(color: HunterTheme.textMuted, fontSize: 12)),
              const SizedBox(height: 12),
              Row(
                children: [
                  _statPill('${ps.focusMinutesToday}m Today', HunterTheme.cyanLight),
                  const SizedBox(width: 8),
                  _statPill('${ps.totalFocusMinutes}m Total', HunterTheme.gold),
                  const SizedBox(width: 8),
                  _statPill('${ps.leisureCreditsMin}m Break Earned', HunterTheme.emerald),
                ],
              ),
              if (ps.leisureCreditsMin >= 15) ...[
                const SizedBox(height: 10),
                SizedBox(
                  width: double.infinity,
                  child: OutlinedButton.icon(
                    onPressed: () {
                      ref.read(personalSystemProvider.notifier).spendLeisureCredits(15);
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          backgroundColor: HunterTheme.surface,
                          content: Text('15m Guilt-Free Break unlocked! Enjoy your earned rest.',
                              style: TextStyle(color: HunterTheme.emerald)),
                        ),
                      );
                    },
                    icon: const Icon(Icons.videogame_asset_rounded, size: 16),
                    label: const Text('Use 15m Guilt-Free Break'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: HunterTheme.emerald,
                      side: BorderSide(color: HunterTheme.emerald.withValues(alpha: 0.6)),
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: 14),

        // 2. Subject & Study Goal
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: HunterTheme.surface,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: HunterTheme.surfaceLight),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('CHOOSE SUBJECT & STUDY GOAL',
                  style: TextStyle(color: HunterTheme.textMuted, fontSize: 11, fontWeight: FontWeight.w800, letterSpacing: 0.8)),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: _subjects.map((s) {
                  final sel = _subject == s;
                  return ChoiceChip(
                    label: Text(s),
                    selected: sel,
                    selectedColor: HunterTheme.cyan,
                    backgroundColor: HunterTheme.abyss,
                    labelStyle: TextStyle(
                      color: sel ? Colors.black : HunterTheme.textMuted,
                      fontWeight: FontWeight.w700,
                      fontSize: 12,
                    ),
                    onSelected: _isRunning ? null : (_) => setState(() => _subject = s),
                  );
                }).toList(),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _goalCtrl,
                enabled: !_isRunning,
                style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13.5),
                decoration: InputDecoration(
                  hintText: 'What will you finish? (e.g. Ch. 4 Science + 10 Qs)',
                  hintStyle: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5),
                  filled: true,
                  fillColor: HunterTheme.abyss,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide(color: HunterTheme.surfaceLight)),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        // 3. Air-Gap Focus Sanctum Timer + Breach Tracker
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: HunterTheme.surface,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(
              color: _breachCount > 0
                  ? HunterTheme.crimson
                  : (_isRunning ? HunterTheme.cyan : HunterTheme.surfaceLight),
              width: _isRunning ? 1.5 : 1,
            ),
          ),
          child: Column(
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Icon(
                        _breachCount > 0 ? Icons.warning_amber_rounded : Icons.shield_rounded,
                        color: _breachCount > 0 ? HunterTheme.crimson : HunterTheme.emerald,
                        size: 16,
                      ),
                      const SizedBox(width: 6),
                      Text(
                        _breachCount > 0 ? 'BREACHES: $_breachCount (STAY IN APP!)' : 'AIR-GAP SHIELD ACTIVE · 0 BREACHES',
                        style: TextStyle(
                          color: _breachCount > 0 ? HunterTheme.crimson : HunterTheme.emerald,
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                  IconButton(
                    tooltip: 'Ambient Focus Audio',
                    onPressed: _toggleAmbient,
                    icon: Icon(
                      _ambientEnabled ? Icons.volume_up_rounded : Icons.volume_off_rounded,
                      color: _ambientEnabled ? HunterTheme.cyanLight : HunterTheme.textMuted,
                      size: 20,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              SizedBox(
                width: 158,
                height: 158,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    SizedBox(
                      width: 158,
                      height: 158,
                      child: CircularProgressIndicator(
                        value: progress,
                        strokeWidth: 9,
                        backgroundColor: HunterTheme.abyss,
                        color: _breachCount > 0 ? HunterTheme.crimson : HunterTheme.cyan,
                      ),
                    ),
                    Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(_fmt(_remainingSeconds),
                            style: TextStyle(color: HunterTheme.textPrimary, fontSize: 32, fontWeight: FontWeight.w900)),
                        Text(_isRunning ? _subject.toUpperCase() : 'READY',
                            style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800, letterSpacing: 1.0)),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                alignment: WrapAlignment.center,
                children: [
                  _presetBtn(5, '5m Stuck?'),
                  _presetBtn(15, '15m'),
                  _presetBtn(25, '25m'),
                  _presetBtn(45, '45m'),
                  _presetBtn(60, '60m'),
                ],
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: _isRunning ? HunterTheme.crimson : HunterTheme.cyan,
                        foregroundColor: _isRunning ? Colors.white : Colors.black,
                        padding: const EdgeInsets.symmetric(vertical: 13),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      onPressed: _toggleTimer,
                      icon: Icon(_isRunning ? Icons.pause_rounded : Icons.play_arrow_rounded),
                      label: Text(_isRunning ? 'Pause' : 'Start Study Sprint',
                          style: const TextStyle(fontWeight: FontWeight.w800)),
                    ),
                  ),
                  if (_isRunning || _remainingSeconds < totalSec) ...[
                    const SizedBox(width: 10),
                    OutlinedButton(
                      style: OutlinedButton.styleFrom(
                        foregroundColor: HunterTheme.emerald,
                        side: BorderSide(color: HunterTheme.emerald),
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      onPressed: _finishEarly,
                      child: const Text('Finish', style: TextStyle(fontWeight: FontWeight.w800)),
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        // 4. Recent Study Sprints
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: HunterTheme.surface,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: HunterTheme.surfaceLight),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('RECENT STUDY SPRINTS (${ps.focusSessionsCount})',
                  style: TextStyle(color: HunterTheme.textMuted, fontSize: 11, fontWeight: FontWeight.w800, letterSpacing: 0.8)),
              const SizedBox(height: 10),
              if (ps.focusLogs.isEmpty)
                Text(
                  'Complete your first sprint above to earn Study XP + Guilt-Free Break minutes!',
                  style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5),
                )
              else
                ...ps.focusLogs.take(5).map((log) {
                  final breaches = (log['breaches'] as num?)?.toInt() ?? 0;
                  return Container(
                    margin: const EdgeInsets.only(bottom: 8),
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: HunterTheme.abyss,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Row(
                      children: [
                        Icon(
                          breaches == 0 ? Icons.verified_rounded : Icons.warning_amber_rounded,
                          color: breaches == 0 ? HunterTheme.emerald : HunterTheme.gold,
                          size: 18,
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('${log['subject']} · ${log['minutes']}m (+${log['xp']} XP)',
                                  style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w700, fontSize: 13)),
                              Text('${log['note']}',
                                  style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.5)),
                            ],
                          ),
                        ),
                      ],
                    ),
                  );
                }),
            ],
          ),
        ),
      ],
    );
  }

  Widget _presetBtn(int mins, String label) {
    final active = _selectedMinutes == mins;
    return GestureDetector(
      onTap: _isRunning ? null : () => _selectPreset(mins),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
        decoration: BoxDecoration(
          color: active ? HunterTheme.cyan.withValues(alpha: 0.22) : HunterTheme.abyss,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: active ? HunterTheme.cyan : HunterTheme.surfaceLight),
        ),
        child: Text(label,
            style: TextStyle(
              color: active ? HunterTheme.cyanLight : HunterTheme.textMuted,
              fontWeight: FontWeight.w700,
              fontSize: 12,
            )),
      ),
    );
  }

  Widget _statPill(String text, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: color.withValues(alpha: 0.45)),
      ),
      child: Text(text, style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.w800)),
    );
  }
}
