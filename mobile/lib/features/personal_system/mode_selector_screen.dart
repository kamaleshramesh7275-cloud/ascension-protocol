import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/hunter_theme.dart';
import '../../core/providers/appearance_provider.dart';
import 'personal_system_provider.dart';

class ModeSelectorScreen extends ConsumerStatefulWidget {
  final VoidCallback? onUnlocked;
  const ModeSelectorScreen({super.key, this.onUnlocked});

  @override
  ConsumerState<ModeSelectorScreen> createState() => _ModeSelectorScreenState();
}

class _ModeSelectorScreenState extends ConsumerState<ModeSelectorScreen> {
  void _openCodeDialog() {
    final ctrl = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => Consumer(
        builder: (ctx, ref, _) {
          final ps = ref.watch(personalSystemProvider);
          return AlertDialog(
            backgroundColor: HunterTheme.surface,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(18),
              side: BorderSide(color: HunterTheme.cyan, width: 1.2),
            ),
            title: Text(
              'Enter Personal Access Code',
              style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w800, fontSize: 18),
            ),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Enter your code ONCE (e.g. ABC-1234-XXXX). You will never need to re-enter it unless you explicitly Log Out.',
                  style: TextStyle(color: HunterTheme.textMuted, fontSize: 13),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: ctrl,
                  textCapitalization: TextCapitalization.characters,
                  style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w700, letterSpacing: 1.2),
                  decoration: InputDecoration(
                    hintText: 'XXX-XXXX-XXXX',
                    hintStyle: TextStyle(color: HunterTheme.textMuted),
                    filled: true,
                    fillColor: HunterTheme.abyss,
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide(color: HunterTheme.surfaceLight)),
                    enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide(color: HunterTheme.surfaceLight)),
                    focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide(color: HunterTheme.cyanLight)),
                  ),
                ),
                if (ps.error != null) ...[
                  const SizedBox(height: 10),
                  Text(ps.error!, style: TextStyle(color: HunterTheme.crimson, fontSize: 12.5)),
                ],
              ],
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.of(ctx).pop(),
                child: Text('Cancel', style: TextStyle(color: HunterTheme.textMuted)),
              ),
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: HunterTheme.cyan,
                  foregroundColor: HunterTheme.abyss,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                onPressed: ps.loading
                    ? null
                    : () async {
                        final ok = await ref.read(personalSystemProvider.notifier).unlockWithCode(ctrl.text);
                        if (ok && ctx.mounted) {
                          Navigator.of(ctx).pop();
                          widget.onUnlocked?.call();
                        }
                      },
                child: ps.loading
                    ? SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: HunterTheme.abyss))
                    : const Text('Unlock VIP System', style: TextStyle(fontWeight: FontWeight.w800)),
              ),
            ],
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    ref.watch(appearanceProvider);
    final ps = ref.watch(personalSystemProvider);
    final hasCachedBundle = ps.bundle != null;

    return Scaffold(
      backgroundColor: HunterTheme.abyss,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                margin: const EdgeInsets.only(bottom: 14),
                decoration: BoxDecoration(
                  color: HunterTheme.surface,
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(color: HunterTheme.cyan),
                ),
                child: Text(
                  'ASCENSION PROTOCOL',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800, letterSpacing: 1.5),
                ),
              ),
              Text(
                'Choose Your System Mode',
                textAlign: TextAlign.center,
                style: TextStyle(color: HunterTheme.textPrimary, fontSize: 28, fontWeight: FontWeight.w800, height: 1.15),
              ),
              const SizedBox(height: 8),
              Text(
                'Your choice is saved automatically. Code is required only once (unless you Log Out).',
                textAlign: TextAlign.center,
                style: TextStyle(color: HunterTheme.textMuted, fontSize: 13.5),
              ),
              const SizedBox(height: 28),
              _buildCard(
                badge: 'STANDARD ACCESS',
                title: 'Normal System',
                desc: 'Full Hunter experience with daily quests, XP, ranks, Shadow Army, Focus Sanctum & AI Roadmap.',
                buttonText: 'Continue to Normal System',
                color: HunterTheme.emerald,
                filled: false,
                onTap: () async {
                  await ref.read(personalSystemProvider.notifier).selectNormalMode();
                  widget.onUnlocked?.call();
                },
              ),
              const SizedBox(height: 16),
              _buildCard(
                badge: 'VIP · ALL 13 THEMES UNLOCKED',
                title: hasCachedBundle ? '${ps.bundle!.profile.clientName}\'s Personal System' : 'Personal System',
                desc: hasCachedBundle
                    ? 'Your Personal System is already unlocked on this device — tap below to enter instantly (no code needed).'
                    : 'Enter your private Access Code once to unlock your custom 120-day workouts, Offline Daily Coach, Indian nutrition, Focus Sanctum, Shadows & ALL 13 Themes.',
                buttonText: hasCachedBundle ? 'Resume Personal System →' : 'Enter Access Code →',
                color: HunterTheme.cyan,
                filled: true,
                onTap: hasCachedBundle
                    ? () async {
                        await ref.read(personalSystemProvider.notifier).resumePersonalMode();
                        widget.onUnlocked?.call();
                      }
                    : _openCodeDialog,
              ),
              const Spacer(),
              Text(
                'Need a personal system? DM @ascensions on Instagram',
                textAlign: TextAlign.center,
                style: TextStyle(color: HunterTheme.textMuted, fontSize: 12),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildCard({
    required String badge,
    required String title,
    required String desc,
    required String buttonText,
    required Color color,
    required bool filled,
    required VoidCallback onTap,
  }) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: HunterTheme.surface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: filled ? color : HunterTheme.surfaceLight, width: filled ? 1.5 : 1),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(badge, style: TextStyle(color: color, fontSize: 10.5, fontWeight: FontWeight.w800, letterSpacing: 1)),
          const SizedBox(height: 6),
          Text(title, style: TextStyle(color: HunterTheme.textPrimary, fontSize: 21, fontWeight: FontWeight.w800)),
          const SizedBox(height: 6),
          Text(desc, style: TextStyle(color: HunterTheme.textMuted, fontSize: 13.5, height: 1.45)),
          const SizedBox(height: 14),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: filled ? color : HunterTheme.abyss,
                foregroundColor: filled ? HunterTheme.abyss : HunterTheme.textPrimary,
                side: filled ? null : BorderSide(color: HunterTheme.surfaceLight),
                padding: const EdgeInsets.symmetric(vertical: 13),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              onPressed: onTap,
              child: Text(buttonText, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14)),
            ),
          ),
        ],
      ),
    );
  }
}
