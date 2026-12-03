import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../api/api_client.dart';
import '../api/api_endpoints.dart';
import '../api/api_error.dart';
import '../providers/auth_provider.dart';
import '../theme/hunter_theme.dart';
import '../../models/user_model.dart';

/// Compact 7-Day Escalating Check-In Reward Ladder on Home.
class DailyCheckInCard extends ConsumerStatefulWidget {
  const DailyCheckInCard({super.key});

  @override
  ConsumerState<DailyCheckInCard> createState() => _DailyCheckInCardState();
}

class _DailyCheckInCardState extends ConsumerState<DailyCheckInCard> {
  bool _loading = true;
  bool _claiming = false;
  bool _canClaim = false;
  int _currentDay = 1;
  List<Map<String, dynamic>> _days = const [];

  @override
  void initState() {
    super.initState();
    _loadStatus();
  }

  Future<void> _loadStatus() async {
    try {
      final dio = await ApiClient.getInstance();
      final res = await dio.get(ApiEndpoints.dailyLoginStatus);
      if (!mounted) return;
      if (res.data is Map<String, dynamic>) {
        final data = res.data as Map<String, dynamic>;
        final rawDays = (data['days'] as List?) ?? const [];
        setState(() {
          _currentDay = (data['currentDay'] as num?)?.toInt() ?? 1;
          _canClaim = data['canClaimToday'] == true;
          _days = rawDays
              .whereType<Map>()
              .take(7)
              .map((m) => Map<String, dynamic>.from(m))
              .toList();
          _loading = false;
        });
        return;
      }
    } catch (_) {}
    if (mounted) setState(() => _loading = false);
  }

  Future<void> _claim() async {
    if (_claiming || !_canClaim) return;
    HapticFeedback.heavyImpact();
    setState(() => _claiming = true);
    final authNotifier = ref.read(authProvider.notifier);

    try {
      final dio = await ApiClient.getInstance();
      final res = await dio.post(ApiEndpoints.dailyLoginClaim);
      if (!mounted) return;
      if (res.data is Map<String, dynamic>) {
        final data = res.data as Map<String, dynamic>;
        if (data['user'] is Map<String, dynamic>) {
          authNotifier.updateUser(
            UserModel.fromJson(data['user'] as Map<String, dynamic>),
          );
        }
        final coins = (data['coinsAwarded'] as num?)?.toInt() ?? 0;
        final xp = (data['xpAwarded'] as num?)?.toInt() ?? 0;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: HunterTheme.surface,
            content: Text(
              'Day $_currentDay Claimed! +$coins Coins${xp > 0 ? " & +$xp XP" : ""}',
              style: TextStyle(color: HunterTheme.gold, fontWeight: FontWeight.bold),
            ),
          ),
        );
      }
      await _loadStatus();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: HunterTheme.crimson,
          content: Text(extractApiError(e, 'Unable to claim check-in reward')),
        ),
      );
    } finally {
      if (mounted) setState(() => _claiming = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading || _days.isEmpty) return const SizedBox.shrink();

    // Once claimed today, show a sleek compact status pill with tomorrow's preview.
    if (!_canClaim) {
      final nextDayNum = (_currentDay % 7) + 1;
      final nextDayData = _days.firstWhere(
        (d) => (d['day'] as num?)?.toInt() == nextDayNum,
        orElse: () => const {'coins': 10},
      );
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          color: HunterTheme.surface,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: HunterTheme.emerald.withValues(alpha: 0.35)),
        ),
        child: Row(
          children: [
            Icon(Icons.check_circle_rounded, color: HunterTheme.emeraldLight, size: 18),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                '7-Day Check-In: Day $_currentDay Claimed • Tomorrow: +${nextDayData['coins'] ?? 10} Coins',
                style: TextStyle(
                  color: HunterTheme.textMuted,
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
        ),
      );
    }

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: HunterTheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: HunterTheme.gold.withValues(alpha: 0.55)),
        boxShadow: [
          BoxShadow(
            color: HunterTheme.gold.withValues(alpha: 0.14),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                '7-DAY CHECK-IN LADDER',
                style: TextStyle(
                  color: HunterTheme.gold,
                  fontWeight: FontWeight.w900,
                  fontSize: 11,
                  letterSpacing: 1.2,
                ),
              ),
              Text(
                'DAY $_currentDay READY',
                style: TextStyle(
                  color: HunterTheme.emeraldLight,
                  fontWeight: FontWeight.w900,
                  fontSize: 10.5,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: _days.map((d) {
              final dayNum = (d['day'] as num?)?.toInt() ?? 1;
              final coins = (d['coins'] as num?)?.toInt() ?? 5;
              final shields = (d['shields'] as num?)?.toInt() ?? 0;
              final status = d['status']?.toString() ?? 'locked';
              final isCurrent = status == 'claimable';
              final isDone = status == 'claimed';
              return Expanded(
                child: Container(
                  margin: EdgeInsets.only(right: dayNum < 7 ? 5 : 0),
                  padding: const EdgeInsets.symmetric(vertical: 7, horizontal: 2),
                  decoration: BoxDecoration(
                    color: isCurrent
                        ? HunterTheme.gold.withValues(alpha: 0.2)
                        : isDone
                            ? HunterTheme.emerald.withValues(alpha: 0.15)
                            : HunterTheme.abyss,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(
                      color: isCurrent
                          ? HunterTheme.gold
                          : isDone
                              ? HunterTheme.emerald.withValues(alpha: 0.5)
                              : HunterTheme.surfaceLight,
                    ),
                  ),
                  child: Column(
                    children: [
                      Text(
                        'D$dayNum',
                        style: TextStyle(
                          color: isCurrent ? HunterTheme.gold : HunterTheme.textMuted,
                          fontSize: 9.5,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        shields > 0 ? '+${coins}c+S' : '+${coins}c',
                        style: TextStyle(
                          color: isDone
                              ? HunterTheme.emeraldLight
                              : isCurrent
                                  ? HunterTheme.textPrimary
                                  : HunterTheme.textMuted,
                          fontSize: 9.5,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }).toList(),
          ),
          const SizedBox(height: 10),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: _claiming ? null : _claim,
              style: ElevatedButton.styleFrom(
                backgroundColor: HunterTheme.gold,
                foregroundColor: Colors.black,
                padding: const EdgeInsets.symmetric(vertical: 11),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              child: Text(
                _claiming ? 'CLAIMING...' : 'CLAIM DAY $_currentDay REWARD',
                style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 12, letterSpacing: 0.8),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
