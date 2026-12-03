import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/api/api_client.dart';
import '../../core/api/api_endpoints.dart';
import '../../core/api/api_error.dart';
import '../../core/providers/appearance_provider.dart';
import '../../core/providers/auth_provider.dart';
import '../../core/providers/time_economy_provider.dart';
import '../../core/observability/app_session_tracker.dart';
import '../../core/services/razorpay_service.dart';
import '../../core/theme/hunter_theme.dart';
import '../../models/user_model.dart';
import '../time_economy/time_vault_screen.dart';

/// Supply Depot Store: Locked until ₹100 Monarch payment via Razorpay;
/// unlocks 5 exclusive selectable themes once paid.
class ShopScreen extends ConsumerStatefulWidget {
  const ShopScreen({super.key});

  @override
  ConsumerState<ShopScreen> createState() => _ShopScreenState();
}

class _ShopScreenState extends ConsumerState<ShopScreen> {
  final RazorpayService _razorpayService = RazorpayService();
  bool _isPaying = false;
  String? _buyingItemKey;

  @override
  void initState() {
    super.initState();
    AppSessionTracker.instance.setActiveScreen('Market / SupplyDepot');
  }

  @override
  void dispose() {
    _razorpayService.dispose();
    super.dispose();
  }

  Future<void> _unlockStoreWithRazorpay(UserModel? user) async {
    if (_isPaying) return;
    HapticFeedback.mediumImpact();
    setState(() => _isPaying = true);

    await _razorpayService.startMonarchCheckout(
      user: user,
      onSuccess: (paymentId) {
        if (!mounted) return;
        setState(() => _isPaying = false);
        final current = ref.read(authProvider).value;
        if (current != null) {
          ref.read(authProvider.notifier).updateUser(current.copyWith(isPremium: true));
        }
        ref.read(authProvider.notifier).checkSession();
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: HunterTheme.surface,
            content: Text(
              'Store unlocked! Choose any of the 5 Monarch themes. ($paymentId)',
              style: TextStyle(color: HunterTheme.gold, fontWeight: FontWeight.bold),
            ),
          ),
        );
      },
      onError: (msg) {
        if (!mounted) return;
        setState(() => _isPaying = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: HunterTheme.surface,
            content: Text(msg, style: TextStyle(color: HunterTheme.crimson)),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authProvider).value;
    final appearance = ref.watch(appearanceProvider);
    final isUnlocked = user?.isPremium ?? false;

    return Scaffold(
      backgroundColor: HunterTheme.abyss,
      appBar: AppBar(
        backgroundColor: HunterTheme.abyss,
        elevation: 0,
        title: Text(
          'SHADOW MONARCH PACK',
          style: TextStyle(
            color: HunterTheme.textPrimary,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.5,
            fontSize: 16,
          ),
        ),
        actions: [
          Container(
            margin: const EdgeInsets.only(right: 14, top: 8, bottom: 8),
            padding: const EdgeInsets.symmetric(horizontal: 12),
            decoration: BoxDecoration(
              color: (isUnlocked ? HunterTheme.emerald : HunterTheme.gold).withValues(alpha: 0.14),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: (isUnlocked ? HunterTheme.emerald : HunterTheme.gold).withValues(alpha: 0.55),
              ),
            ),
            child: Row(
              children: [
                Icon(
                  isUnlocked ? Icons.lock_open_rounded : Icons.lock_rounded,
                  color: isUnlocked ? HunterTheme.emeraldLight : HunterTheme.gold,
                  size: 15,
                ),
                const SizedBox(width: 5),
                Text(
                  isUnlocked ? 'UNLOCKED' : 'LOCKED',
                  style: TextStyle(
                    color: isUnlocked ? HunterTheme.emeraldLight : HunterTheme.gold,
                    fontWeight: FontWeight.w900,
                    fontSize: 11,
                    letterSpacing: 1,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      body: isUnlocked
          ? _buildUnlockedStore(appearance)
          : _buildLockedStore(user),
    );
  }

  Widget _buildLockedStore(UserModel? user) {
    final summary = ref.watch(timeEconomyProvider).valueOrNull ?? const TimeEconomySummary();
    final cfg = summary.config;
    final minted = summary.totalCapitalMinted30d > 0
        ? summary.totalCapitalMinted30d
        : summary.todayInvoice.capitalEarned;

    return ListView(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 20),
      children: [
        Container(
          padding: const EdgeInsets.all(22),
          decoration: BoxDecoration(
            color: HunterTheme.surface,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: HunterTheme.gold.withValues(alpha: 0.6), width: 1.5),
            boxShadow: [
              BoxShadow(
                color: HunterTheme.gold.withValues(alpha: 0.14),
                blurRadius: 24,
                spreadRadius: 2,
              ),
            ],
          ),
          child: Column(
            children: [
              Container(
                width: 72,
                height: 72,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: HunterTheme.gold.withValues(alpha: 0.12),
                  border: Border.all(color: HunterTheme.gold.withValues(alpha: 0.6), width: 1.8),
                ),
                child: Icon(Icons.workspace_premium_rounded, color: HunterTheme.gold, size: 36),
              ),
              const SizedBox(height: 14),
              Text(
                'SHADOW MONARCH PACK',
                style: TextStyle(
                  color: HunterTheme.gold,
                  fontWeight: FontWeight.w900,
                  fontSize: 19,
                  letterSpacing: 2,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                minted > 0
                    ? 'You have already minted ${cfg.formatMoney(minted)} of Time Capital.\nUnlock the full Sovereign Time Engine & 8 Themes forever for ₹100 (less than 10 mins of your hourly value).'
                    : 'Unlock the full Sovereign Time Engine, practical productivity tools, and all 8 exclusive themes forever for a one-time ₹100.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: HunterTheme.textMuted,
                  fontSize: 12.5,
                  height: 1.5,
                ),
              ),
              const SizedBox(height: 14),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _packPerk('Sovereign Leisure Vault (Guilt-Free Rest Timer)'),
                  _packPerk('Unlimited 9 PM Wasted Life Invoices & Emergency Sprints'),
                  _packPerk('Quick Brain-Dump -> Timed Execution Queue'),
                  _packPerk('1-Year Trajectory Fork & Memento Mori 4,000-Week Grid'),
                  _packPerk('All 8 Exclusive Monarch Themes (Instant Switch)'),
                ],
              ),
              const SizedBox(height: 18),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  onPressed: _isPaying ? null : () => _unlockStoreWithRazorpay(user),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: HunterTheme.gold,
                    foregroundColor: Colors.black,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  icon: _isPaying
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(strokeWidth: 2, color: Colors.black),
                        )
                      : const Icon(Icons.bolt_rounded, size: 20),
                  label: Text(
                    _isPaying ? 'OPENING RAZORPAY...' : 'UNLOCK SHADOW MONARCH PACK — ₹100',
                    style: const TextStyle(
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.8,
                      fontSize: 13,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),
        ..._buildCoinStoreSection(user, ref.watch(appearanceProvider)),
        const SizedBox(height: 24),
        Text(
          '8 EXCLUSIVE THEMES INCLUDED',
          style: TextStyle(
            color: HunterTheme.textMuted,
            fontWeight: FontWeight.bold,
            fontSize: 11,
            letterSpacing: 1.4,
          ),
        ),
        const SizedBox(height: 12),
        ...HunterTheme.storeThemes.map((id) {
          final palette = HunterTheme.paletteFor(id);
          return Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: palette.abyss,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: palette.surfaceLight),
            ),
            child: Row(
              children: [
                _swatchRow(palette),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        palette.name,
                        style: TextStyle(
                          color: palette.textPrimary,
                          fontWeight: FontWeight.bold,
                          fontSize: 14,
                        ),
                      ),
                      Text(
                        palette.subtitle,
                        style: TextStyle(color: palette.textMuted, fontSize: 11.5),
                      ),
                    ],
                  ),
                ),
                Icon(Icons.lock_rounded, color: HunterTheme.gold.withValues(alpha: 0.7), size: 18),
              ],
            ),
          );
        }),
      ],
    );
  }

  Widget _buildUnlockedStore(AppearanceState appearance) {
    final notifier = ref.read(appearanceProvider.notifier);

    return ListView(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
      children: [
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: HunterTheme.surface,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: HunterTheme.emerald.withValues(alpha: 0.45)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(Icons.workspace_premium_rounded, color: HunterTheme.gold, size: 28),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'SHADOW MONARCH PACK UNLOCKED',
                          style: TextStyle(
                            color: HunterTheme.gold,
                            fontWeight: FontWeight.w900,
                            fontSize: 13,
                            letterSpacing: 1.2,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'All 8 Monarch Themes, Sovereign Time Vault, Top 3 Priorities, 60s Urge Reset & Playbooks are active.',
                          style: TextStyle(color: HunterTheme.textMuted, fontSize: 12),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  onPressed: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const TimeVaultScreen()),
                    );
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: HunterTheme.gold,
                    foregroundColor: Colors.black,
                  ),
                  icon: const Icon(Icons.bolt_rounded, size: 18),
                  label: const Text(
                    'OPEN SOVEREIGN TIME VAULT & PRO TOOLS',
                    style: TextStyle(fontWeight: FontWeight.w900, fontSize: 12),
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        Text(
          'CHOOSE YOUR MONARCH THEME (${HunterTheme.storeThemes.length} AVAILABLE)',
          style: TextStyle(
            color: HunterTheme.cyanLight,
            fontWeight: FontWeight.bold,
            fontSize: 11.5,
            letterSpacing: 1.3,
          ),
        ),
        const SizedBox(height: 12),
        ...HunterTheme.storeThemes.map((id) {
          final palette = HunterTheme.paletteFor(id);
          final isEquipped = appearance.themeId == id;

          return Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: palette.abyss,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(
                color: isEquipped ? palette.cyan : palette.surfaceLight,
                width: isEquipped ? 2 : 1,
              ),
              boxShadow: isEquipped
                  ? [
                      BoxShadow(
                        color: palette.cyan.withValues(alpha: 0.25),
                        blurRadius: 14,
                      ),
                    ]
                  : null,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    _swatchRow(palette),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            palette.name,
                            style: TextStyle(
                              color: palette.textPrimary,
                              fontWeight: FontWeight.w900,
                              fontSize: 15,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            palette.subtitle,
                            style: TextStyle(color: palette.textMuted, fontSize: 12),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: isEquipped
                        ? null
                        : () {
                            HapticFeedback.selectionClick();
                            notifier.setTheme(id);
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                backgroundColor: palette.surface,
                                content: Text(
                                  'Equipped ${palette.name} theme!',
                                  style: TextStyle(
                                    color: palette.cyanLight,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ),
                            );
                          },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: isEquipped ? palette.surfaceLight : palette.cyan,
                      foregroundColor: isEquipped ? palette.cyanLight : Colors.black,
                      disabledBackgroundColor: palette.surfaceLight,
                      disabledForegroundColor: palette.cyanLight,
                      padding: const EdgeInsets.symmetric(vertical: 11),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                    icon: Icon(
                      isEquipped ? Icons.check_circle_rounded : Icons.palette_rounded,
                      size: 17,
                    ),
                    label: Text(
                      isEquipped ? 'EQUIPPED' : 'EQUIP THEME',
                      style: const TextStyle(fontWeight: FontWeight.w900, letterSpacing: 1),
                    ),
                  ),
                ),
              ],
            ),
          );
        }),
        const SizedBox(height: 8),
        TextButton.icon(
          onPressed: () {
            HapticFeedback.selectionClick();
            notifier.setTheme(HunterThemeId.systemAbyss);
          },
          icon: Icon(Icons.restore_rounded, color: HunterTheme.textMuted, size: 18),
          label: Text(
            'Reset to Classic System Blue',
            style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5),
          ),
        ),
      ],
    );
  }

  Future<void> _buyCoinItem(
    String itemKey, {
    HunterThemeId? equipTheme,
    HunterFontId? equipFont,
  }) async {
    if (_buyingItemKey != null) return;
    HapticFeedback.mediumImpact();
    setState(() => _buyingItemKey = itemKey);
    try {
      final dio = await ApiClient.getInstance();
      final res = await dio.post(
        ApiEndpoints.shopCoinPurchase,
        data: {'itemKey': itemKey},
      );
      if (!mounted) return;
      if (res.data is Map<String, dynamic>) {
        final data = res.data as Map<String, dynamic>;
        if (data['user'] is Map<String, dynamic>) {
          ref.read(authProvider.notifier).updateUser(
                UserModel.fromJson(data['user'] as Map<String, dynamic>),
              );
        }
        if (equipTheme != null) {
          await ref.read(appearanceProvider.notifier).setTheme(equipTheme);
        }
        if (equipFont != null) {
          await ref.read(appearanceProvider.notifier).setFont(equipFont);
        }
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: HunterTheme.surface,
            content: Text(
              data['message']?.toString() ?? 'Item unlocked!',
              style: TextStyle(color: HunterTheme.emeraldLight, fontWeight: FontWeight.bold),
            ),
          ),
        );
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: HunterTheme.crimson,
          content: Text(extractApiError(e, 'Unable to purchase item')),
        ),
      );
    } finally {
      if (mounted) setState(() => _buyingItemKey = null);
    }
  }

  List<Widget> _buildCoinStoreSection(UserModel? user, AppearanceState appearance) {
    final ownedRaw = (user?.assessmentData?['ownedCoinCosmetics'] as List?) ?? const [];
    final owned = ownedRaw.map((e) => e.toString()).toSet();

    final starterThemes = [
      ('cobalt_striker', HunterThemeId.cobaltStriker, 5),
      ('obsidian_amber', HunterThemeId.obsidianAmber, 5),
    ];

    final fontPacks = [
      ('tactical_grotesk', HunterFontId.tacticalGrotesk, 'Tactical Grotesk', 'Clean geometric sans', 15),
      ('terminal_mono', HunterFontId.terminalMono, 'Terminal Mono', 'Crisp tactical monospace', 15),
    ];

    final consumables = [
      ('mana_shield', 'Mana Shield (+1 Shield)', 'Protects your streak if you miss 1 day', 50, Icons.shield_rounded, HunterTheme.cyan),
      ('xp_potion', 'XP Boost Potion (+50 XP)', 'Instant +50 XP toward next Level & Rank', 30, Icons.bolt_rounded, HunterTheme.gold),
      ('penalty_scroll', 'Penalty Escape Scroll', 'Clears an active Penalty Zone lock immediately', 40, Icons.lock_open_rounded, HunterTheme.crimson),
      ('stat_tome', 'Ability Point Tome (+1 Pt)', 'Grants +1 Stat Point for Hunter Attributes', 80, Icons.auto_stories_rounded, HunterTheme.purple),
    ];

    return [
      Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            'COIN STORE • STARTER THEMES (5 COINS)',
            style: TextStyle(
              color: HunterTheme.cyanLight,
              fontWeight: FontWeight.w900,
              fontSize: 11,
              letterSpacing: 1.2,
            ),
          ),
          Text(
            '${user?.coins ?? 0} Coins',
            style: TextStyle(
              color: HunterTheme.gold,
              fontWeight: FontWeight.w900,
              fontSize: 12,
            ),
          ),
        ],
      ),
      const SizedBox(height: 10),
      ...starterThemes.map((entry) {
        final key = entry.$1;
        final themeId = entry.$2;
        final cost = entry.$3;
        final palette = HunterTheme.paletteFor(themeId);
        final isOwned = owned.contains(key);
        final isActive = appearance.themeId == themeId;
        return Container(
          margin: const EdgeInsets.only(bottom: 10),
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: palette.abyss,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: isActive ? palette.cyan : palette.surfaceLight,
              width: isActive ? 1.5 : 1.0,
            ),
          ),
          child: Row(
            children: [
              _swatchRow(palette),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      palette.name,
                      style: TextStyle(
                        color: palette.textPrimary,
                        fontWeight: FontWeight.bold,
                        fontSize: 14,
                      ),
                    ),
                    Text(
                      palette.subtitle,
                      style: TextStyle(color: palette.textMuted, fontSize: 11.5),
                    ),
                  ],
                ),
              ),
              ElevatedButton(
                onPressed: _buyingItemKey != null
                    ? null
                    : () {
                        if (isOwned) {
                          ref.read(appearanceProvider.notifier).setTheme(themeId);
                        } else {
                          _buyCoinItem(key, equipTheme: themeId);
                        }
                      },
                style: ElevatedButton.styleFrom(
                  backgroundColor: isActive ? HunterTheme.emerald : HunterTheme.gold,
                  foregroundColor: Colors.black,
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                ),
                child: Text(
                  isActive
                      ? 'ACTIVE'
                      : isOwned
                          ? 'EQUIP'
                          : _buyingItemKey == key
                              ? '...'
                              : '$cost COINS',
                  style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 11),
                ),
              ),
            ],
          ),
        );
      }),
      const SizedBox(height: 16),
      Text(
        'COIN STORE • FONTS & UPGRADES',
        style: TextStyle(
          color: HunterTheme.textMuted,
          fontWeight: FontWeight.bold,
          fontSize: 11,
          letterSpacing: 1.2,
        ),
      ),
      const SizedBox(height: 10),
      ...fontPacks.map((f) {
        final key = f.$1;
        final fontId = f.$2;
        final title = f.$3;
        final sub = f.$4;
        final cost = f.$5;
        final isOwned = owned.contains(key);
        final isActive = appearance.fontId == fontId;
        return Container(
          margin: const EdgeInsets.only(bottom: 8),
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: HunterTheme.surface,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: isActive ? HunterTheme.cyan : HunterTheme.surfaceLight),
          ),
          child: Row(
            children: [
              Icon(Icons.font_download_rounded, color: HunterTheme.cyanLight, size: 22),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.bold, fontSize: 13.5)),
                    Text(sub, style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.5)),
                  ],
                ),
              ),
              ElevatedButton(
                onPressed: _buyingItemKey != null
                    ? null
                    : () {
                        if (isOwned) {
                          ref.read(appearanceProvider.notifier).setFont(fontId);
                        } else {
                          _buyCoinItem(key, equipFont: fontId);
                        }
                      },
                style: ElevatedButton.styleFrom(
                  backgroundColor: isActive ? HunterTheme.emerald : HunterTheme.cyan,
                  foregroundColor: Colors.black,
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                ),
                child: Text(
                  isActive
                      ? 'ACTIVE'
                      : isOwned
                          ? 'EQUIP'
                          : '$cost COINS',
                  style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 11),
                ),
              ),
            ],
          ),
        );
      }),
      ...consumables.map((c) {
        final key = c.$1;
        final title = c.$2;
        final sub = c.$3;
        final cost = c.$4;
        final icon = c.$5;
        final color = c.$6;
        return Container(
          margin: const EdgeInsets.only(bottom: 8),
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: HunterTheme.surface,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: color.withValues(alpha: 0.3)),
          ),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(icon, color: color, size: 20),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.bold, fontSize: 13.5)),
                    Text(sub, style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.5)),
                  ],
                ),
              ),
              ElevatedButton(
                onPressed: _buyingItemKey != null ? null : () => _buyCoinItem(key),
                style: ElevatedButton.styleFrom(
                  backgroundColor: HunterTheme.gold,
                  foregroundColor: Colors.black,
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                ),
                child: Text(
                  _buyingItemKey == key ? '...' : '$cost COINS',
                  style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 11),
                ),
              ),
            ],
          ),
        );
      }),
    ];
  }

  Widget _packPerk(String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 5),
      child: Row(
        children: [
          Icon(Icons.check_circle_rounded, color: HunterTheme.emeraldLight, size: 15),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              text,
              style: TextStyle(color: HunterTheme.textPrimary, fontSize: 12),
            ),
          ),
        ],
      ),
    );
  }

  Widget _swatchRow(HunterPalette palette) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        _dot(palette.surface),
        const SizedBox(width: 4),
        _dot(palette.cyan),
        const SizedBox(width: 4),
        _dot(palette.purple),
        const SizedBox(width: 4),
        _dot(palette.gold),
      ],
    );
  }

  Widget _dot(Color color) {
    return Container(
      width: 12,
      height: 12,
      decoration: BoxDecoration(
        color: color,
        shape: BoxShape.circle,
        border: Border.all(color: Colors.white24, width: 0.8),
      ),
    );
  }
}
