import 'dart:async';
import 'dart:io';
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/api/api_client.dart';
import '../../core/api/api_endpoints.dart';
import '../../core/theme/hunter_theme.dart';
import '../../core/widgets/arise_ui_components.dart';

class StoryShareCardSheet extends StatefulWidget {
  final String hunterName;
  final int level;
  final String tier;
  final int streak;
  final String headline;
  final String metricLabel;
  final String metricValue;
  final String referralCode;
  final String cardType;

  const StoryShareCardSheet({
    super.key,
    required this.hunterName,
    required this.level,
    required this.tier,
    required this.streak,
    required this.headline,
    required this.metricLabel,
    required this.metricValue,
    required this.referralCode,
    this.cardType = 'workout',
  });

  static Future<void> show(
    BuildContext context, {
    required String hunterName,
    required int level,
    required String tier,
    required int streak,
    required String headline,
    required String metricLabel,
    required String metricValue,
    required String referralCode,
    String cardType = 'workout',
  }) {
    return showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: HunterTheme.abyss,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (_) => StoryShareCardSheet(
        hunterName: hunterName,
        level: level,
        tier: tier,
        streak: streak,
        headline: headline,
        metricLabel: metricLabel,
        metricValue: metricValue,
        referralCode: referralCode,
        cardType: cardType,
      ),
    );
  }

  @override
  State<StoryShareCardSheet> createState() => _StoryShareCardSheetState();
}

class _StoryShareCardSheetState extends State<StoryShareCardSheet> {
  final GlobalKey _cardKey = GlobalKey();
  final TextEditingController _igHandleController = TextEditingController();
  bool _busy = false;
  bool _hasSharedToInsta = false;
  DateTime? _verifyAfter;
  Timer? _countdownTimer;
  String? _statusMsg;

  @override
  void dispose() {
    _countdownTimer?.cancel();
    _igHandleController.dispose();
    super.dispose();
  }

  Future<File?> _capturePng({bool saveToDownloads = false}) async {
    final boundary =
        _cardKey.currentContext?.findRenderObject() as RenderRepaintBoundary?;
    if (boundary == null) return null;
    final image = await boundary.toImage(pixelRatio: 3.0);
    final byteData = await image.toByteData(format: ui.ImageByteFormat.png);
    if (byteData == null) return null;
    final bytes = byteData.buffer.asUint8List();

    Directory dir;
    if (saveToDownloads && Platform.isAndroid) {
      dir = Directory('/storage/emulated/0/Download');
      if (!await dir.exists()) {
        dir = await getApplicationDocumentsDirectory();
      }
    } else {
      dir = await getTemporaryDirectory();
    }
    final file = File(
      '${dir.path}/ascension_${widget.cardType}_${DateTime.now().millisecondsSinceEpoch}.png',
    );
    await file.writeAsBytes(bytes);
    return file;
  }

  Future<void> _trackShare(String channel) async {
    try {
      final dio = await ApiClient.getInstance();
      await dio.post(
        ApiEndpoints.referralTrackShare,
        data: {'channel': channel},
      );
    } catch (_) {}
  }

  Future<void> _shareToInstagramStory() async {
    setState(() => _busy = true);
    try {
      final file = await _capturePng();
      await _trackShare('instagram_story');
      if (file != null) {
        await Share.shareXFiles(
          [XFile(file.path)],
          text:
              'Cleared my Sung Jin-Woo Quest on Ascension Protocol! Join with code ${widget.referralCode}: https://ascensions.in/join/${widget.referralCode}',
        );
      }
      if (mounted) {
        setState(() {
          _hasSharedToInsta = true;
          _statusMsg = 'Shared! Send your Story screenshot to @ascensions.in to claim extra rewards.';
        });
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _shareToWhatsApp() async {
    await _trackShare('whatsapp');
    final text = Uri.encodeComponent(
      'I just cleared ${widget.headline} (${widget.metricValue}) on Ascension Protocol! Join my Solo Leveling Raid Squad for +2 Mana Shields: https://ascensions.in/join/${widget.referralCode}',
    );
    final uri = Uri.parse('https://wa.me/?text=$text');
    await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (mounted) {
      setState(() => _statusMsg = 'WhatsApp invite opened!');
    }
  }

  Future<void> _downloadCard() async {
    setState(() => _busy = true);
    try {
      final file = await _capturePng(saveToDownloads: true);
      await _trackShare('download');
      if (mounted) {
        setState(() {
          _statusMsg = file != null
              ? 'Card saved to ${file.path}'
              : 'Could not save card.';
        });
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _submitScreenshotClaim() async {
    setState(() => _busy = true);
    try {
      final dio = await ApiClient.getInstance();
      final res = await dio.post(
        ApiEndpoints.referralStoryClaim,
        data: {
          'instagramHandle': _igHandleController.text.trim(),
          'cardType': widget.cardType,
        },
      );
      final claim = res.data?['claim'];
      final verifyStr = claim?['verifyAfter']?.toString();
      final parsed = verifyStr != null
          ? DateTime.tryParse(verifyStr)
          : DateTime.now().add(const Duration(hours: 24));
      if (mounted) {
        setState(() {
          _verifyAfter = parsed ?? DateTime.now().add(const Duration(hours: 24));
          _statusMsg = null;
        });
        _countdownTimer?.cancel();
        _countdownTimer = Timer.periodic(const Duration(seconds: 30), (_) {
          if (mounted) setState(() {});
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _statusMsg = 'Could not submit claim. Check connection.');
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  String _formatRemaining(DateTime target) {
    final diff = target.difference(DateTime.now());
    if (diff.isNegative) return 'Ready for verification';
    final h = diff.inHours;
    final m = diff.inMinutes % 60;
    return '${h}h ${m}m remaining';
  }

  @override
  Widget build(BuildContext context) {
    final inviteUrl = 'ascensions.in/join/${widget.referralCode}';

    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 42,
              height: 4,
              decoration: BoxDecoration(
                color: HunterTheme.surfaceLight,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
            const SizedBox(height: 14),
            Text(
              'SOLO LEVELING STORY CARD',
              style: HunterTheme.monarchWordmarkStyle(
                fontSize: 15,
                color: HunterTheme.cyanLight,
                letterSpacing: 1.8,
              ),
            ),
            const SizedBox(height: 14),

            // Shareable 9:16-style Card
            RepaintBoundary(
              key: _cardKey,
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.all(22),
                decoration: BoxDecoration(
                  color: const Color(0xFF050B14),
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: HunterTheme.cyan, width: 1.5),
                  boxShadow: [
                    BoxShadow(
                      color: HunterTheme.cyan.withValues(alpha: 0.2),
                      blurRadius: 24,
                    ),
                  ],
                ),
                child: Column(
                  children: [
                    Text(
                      '(!) SYSTEM QUEST CLEARED',
                      style: HunterTheme.monarchWordmarkStyle(
                        fontSize: 13,
                        color: HunterTheme.cyanLight,
                        letterSpacing: 2.0,
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      widget.headline,
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 22,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 14),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 18,
                        vertical: 12,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFF0B1422),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: HunterTheme.cardBorder),
                      ),
                      child: Column(
                        children: [
                          Text(
                            widget.metricValue,
                            style: TextStyle(
                              color: HunterTheme.emeraldLight,
                              fontSize: 24,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            widget.metricLabel,
                            style: TextStyle(
                              color: HunterTheme.textMuted,
                              fontSize: 11,
                              letterSpacing: 1.0,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      '${widget.hunterName} • LV.${widget.level} • RANK ${widget.tier} • ${widget.streak}D STREAK',
                      style: TextStyle(
                        color: HunterTheme.textPrimary,
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Text(
                      'Join my Squad: $inviteUrl',
                      style: TextStyle(
                        color: HunterTheme.cyanLight,
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
            ),

            const SizedBox(height: 16),

            // Share to IG Story (Primary)
            HunterPillButton(
              label: 'Share to Instagram Story',
              isLoading: _busy,
              isCyanGradient: true,
              leadingIcon: const Icon(Icons.camera_alt_outlined, color: Colors.white, size: 18),
              onPressed: _busy ? null : _shareToInstagramStory,
            ),
            const SizedBox(height: 10),

            // WhatsApp + Download PNG Row
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: _busy ? null : _shareToWhatsApp,
                    icon: Icon(Icons.share_outlined, size: 17, color: HunterTheme.emeraldLight),
                    label: Text(
                      'WhatsApp',
                      style: TextStyle(
                        color: HunterTheme.emeraldLight,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 13),
                      side: BorderSide(color: HunterTheme.emerald.withValues(alpha: 0.5)),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: _busy ? null : _downloadCard,
                    icon: const Icon(Icons.download_rounded, size: 17, color: Colors.white),
                    label: const Text(
                      'Download PNG',
                      style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700),
                    ),
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 13),
                      side: BorderSide(color: HunterTheme.cardBorder),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                    ),
                  ),
                ),
              ],
            ),

            if (_statusMsg != null) ...[
              const SizedBox(height: 10),
              Text(
                _statusMsg!,
                textAlign: TextAlign.center,
                style: TextStyle(color: HunterTheme.cyanLight, fontSize: 12),
              ),
            ],

            // Strict Post-Share Proof Step (hidden until user actually shares to IG Story!)
            if (_hasSharedToInsta && _verifyAfter == null) ...[
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: HunterTheme.surface,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: HunterTheme.gold.withValues(alpha: 0.55)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'UNLOCK EXTRA IG STORY REWARD (+500 XP, +3 SHIELDS & PREMIUM PACK CREDIT)',
                      style: TextStyle(
                        color: HunterTheme.gold,
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Send a screenshot of your Instagram Story to our official Instagram (@ascensions.in), then tap below to start verification.',
                      style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5, height: 1.4),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: _igHandleController,
                      style: const TextStyle(color: Colors.white, fontSize: 14),
                      decoration: InputDecoration(
                        hintText: 'Your Instagram @username (optional)',
                        hintStyle: TextStyle(color: HunterTheme.textMuted),
                        filled: true,
                        fillColor: HunterTheme.abyss,
                        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(10),
                          borderSide: BorderSide(color: HunterTheme.cardBorder),
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),
                    HunterPillButton(
                      label: 'I Sent Screenshot on Instagram',
                      height: 46,
                      isLoading: _busy,
                      onPressed: _busy ? null : _submitScreenshotClaim,
                    ),
                  ],
                ),
              ),
            ],

            // 24-Hour Verification Countdown (shown ONLY after screenshot submission!)
            if (_verifyAfter != null) ...[
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFF08101C),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: HunterTheme.cyan),
                ),
                child: Row(
                  children: [
                    Icon(Icons.hourglass_top_rounded, color: HunterTheme.cyanLight),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '24H VERIFICATION ACTIVE',
                            style: TextStyle(
                              color: HunterTheme.cyanLight,
                              fontSize: 11.5,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '${_formatRemaining(_verifyAfter!)} — +500 XP, +3 Shields, +200 Coins & Premium Pack credit queued.',
                            style: TextStyle(color: HunterTheme.textPrimary, fontSize: 12),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
