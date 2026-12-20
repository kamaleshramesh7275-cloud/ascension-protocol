import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'personal_system_provider.dart';

class ModeSelectorScreen extends ConsumerStatefulWidget {
  final VoidCallback? onUnlocked;
  const ModeSelectorScreen({super.key, this.onUnlocked});

  @override
  ConsumerState<ModeSelectorScreen> createState() => _ModeSelectorScreenState();
}

class _ModeSelectorScreenState extends ConsumerState<ModeSelectorScreen> {
  static const _bg = Color(0xFF191922);
  static const _card = Color(0xFF242430);
  static const _border = Color(0xFF353545);
  static const _accent = Color(0xFF6366F1);
  static const _accentLight = Color(0xFFA5B4FC);

  void _openCodeDialog() {
    final ctrl = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => Consumer(
        builder: (ctx, ref, _) {
          final ps = ref.watch(personalSystemProvider);
          return AlertDialog(
            backgroundColor: _card,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(18),
              side: const BorderSide(color: _accent, width: 1.2),
            ),
            title: const Text(
              'Enter Personal Access Code',
              style: TextStyle(color: Color(0xFFF4F4F5), fontWeight: FontWeight.w800, fontSize: 18),
            ),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Enter the unique code emailed to you (example: PRD-2034-8X9K) to load your custom 120-day system.',
                  style: TextStyle(color: Color(0xFFD4D4D8), fontSize: 13),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: ctrl,
                  textCapitalization: TextCapitalization.characters,
                  style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, letterSpacing: 1.2),
                  decoration: InputDecoration(
                    hintText: 'PRD-XXXX-XXXX',
                    hintStyle: const TextStyle(color: Color(0xFF71717A)),
                    filled: true,
                    fillColor: _bg,
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: _border)),
                    enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: _border)),
                    focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: _accentLight)),
                  ),
                ),
                if (ps.error != null) ...[
                  const SizedBox(height: 10),
                  Text(ps.error!, style: const TextStyle(color: Color(0xFFFCA5A5), fontSize: 12.5)),
                ],
              ],
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.of(ctx).pop(),
                child: const Text('Cancel', style: TextStyle(color: Color(0xFFD4D4D8))),
              ),
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: _accent,
                  foregroundColor: Colors.white,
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
                    ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : const Text('Unlock System', style: TextStyle(fontWeight: FontWeight.w700)),
              ),
            ],
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _bg,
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
                  color: const Color(0xFF312E81),
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(color: _accent),
                ),
                child: const Text(
                  'ASCENSION PROTOCOL',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Color(0xFFC7D2FE), fontSize: 11, fontWeight: FontWeight.w800, letterSpacing: 1.5),
                ),
              ),
              const Text(
                'Choose Your System Mode',
                textAlign: TextAlign.center,
                style: TextStyle(color: Color(0xFFF4F4F5), fontSize: 28, fontWeight: FontWeight.w800, height: 1.15),
              ),
              const SizedBox(height: 8),
              const Text(
                'You can switch between Normal and Personal System anytime inside Settings.',
                textAlign: TextAlign.center,
                style: TextStyle(color: Color(0xFFD4D4D8), fontSize: 14),
              ),
              const SizedBox(height: 28),
              _buildCard(
                badge: 'STANDARD ACCESS',
                title: 'Normal System',
                desc: 'Full Hunter experience with daily quests, XP, ranks, Shadow Army, Focus Sanctum & AI Roadmap.',
                buttonText: 'Continue to Normal System',
                color: const Color(0xFF38BDF8),
                filled: false,
                onTap: () async {
                  await ref.read(personalSystemProvider.notifier).selectNormalMode();
                  widget.onUnlocked?.call();
                },
              ),
              const SizedBox(height: 16),
              _buildCard(
                badge: 'CUSTOM 1-ON-1 CALIBRATED',
                title: 'Personal System',
                desc: 'Enter your private Access Code to unlock your custom 120-day workouts, Daily Check-In Coach, Indian nutrition plan & progress lab.',
                buttonText: 'Enter Access Code →',
                color: _accent,
                filled: true,
                onTap: _openCodeDialog,
              ),
              const Spacer(),
              const Text(
                'Need a personal system? DM @ascensions on Instagram',
                textAlign: TextAlign.center,
                style: TextStyle(color: Color(0xFFA1A1AA), fontSize: 12),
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
        color: _card,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: filled ? color : _border, width: filled ? 1.5 : 1),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(badge, style: TextStyle(color: filled ? _accentLight : color, fontSize: 10.5, fontWeight: FontWeight.w800, letterSpacing: 1)),
          const SizedBox(height: 6),
          Text(title, style: const TextStyle(color: Color(0xFFF4F4F5), fontSize: 21, fontWeight: FontWeight.w800)),
          const SizedBox(height: 6),
          Text(desc, style: const TextStyle(color: Color(0xFFE4E4E7), fontSize: 13.5, height: 1.45)),
          const SizedBox(height: 14),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: filled ? color : _bg,
                foregroundColor: Colors.white,
                side: filled ? null : const BorderSide(color: _border),
                padding: const EdgeInsets.symmetric(vertical: 13),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              onPressed: onTap,
              child: Text(buttonText, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
            ),
          ),
        ],
      ),
    );
  }
}
