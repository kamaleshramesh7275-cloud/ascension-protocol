import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import '../notifications/notification_service.dart';
import '../services/app_update_service.dart';
import '../theme/hunter_theme.dart';

class ForceUpdateGate extends StatefulWidget {
  final Widget child;
  const ForceUpdateGate({super.key, required this.child});

  static _ForceUpdateGateState? _activeState;

  static void triggerCheck({bool autoStart = false}) {
    _activeState?._checkVersion(force: true, autoStart: autoStart);
  }

  @override
  State<ForceUpdateGate> createState() => _ForceUpdateGateState();
}

class _ForceUpdateGateState extends State<ForceUpdateGate>
    with WidgetsBindingObserver {
  AppVersionManifest? _pendingManifest;
  bool _dismissedOptional = false;
  bool _isDownloading = false;
  bool _isReadyToInstall = false;
  double _progress = 0.0;
  String? _errorMsg;
  DateTime? _lastCheckAt;

  @override
  void initState() {
    super.initState();
    ForceUpdateGate._activeState = this;
    WidgetsBinding.instance.addObserver(this);
    final autoStart = NotificationService.pendingPatchAutoUpdate;
    NotificationService.pendingPatchAutoUpdate = false;
    _checkVersion(force: true, autoStart: autoStart);
  }

  @override
  void dispose() {
    if (ForceUpdateGate._activeState == this) {
      ForceUpdateGate._activeState = null;
    }
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      final autoStart = NotificationService.pendingPatchAutoUpdate;
      NotificationService.pendingPatchAutoUpdate = false;
      _checkVersion(
        force: autoStart || _pendingManifest != null,
        autoStart: autoStart,
      );
    }
  }

  Future<void> _checkVersion({required bool force, bool autoStart = false}) async {
    if (kIsWeb || !Platform.isAndroid) return;
    final now = DateTime.now();
    if (!force &&
        _lastCheckAt != null &&
        now.difference(_lastCheckAt!).inSeconds < 3) {
      return;
    }
    _lastCheckAt = now;

    final manifest = await AppUpdateService.checkForUpdate();
    if (!mounted || manifest == null) return;

    if (!manifest.updateAvailable) {
      if (_pendingManifest != null) {
        setState(() => _pendingManifest = null);
      }
      return;
    }

    final cachedPath = await AppUpdateService.getCachedApkIfReady(manifest);
    if (!mounted) return;

    setState(() {
      _pendingManifest = manifest;
      _isReadyToInstall = cachedPath != null;
      if (manifest.isMandatory) {
        _dismissedOptional = false;
      }
    });

    if (autoStart && !_isDownloading) {
      if (cachedPath != null) {
        try {
          final res = await AppUpdateService.installApk(cachedPath);
          if (res.type.name != 'done' && mounted) {
            setState(() => _errorMsg = 'Allow "Install unknown apps" and tap INSTALL: ${res.message}');
          }
        } catch (e) {
          if (mounted) {
            setState(() => _errorMsg = e.toString().replaceFirst('Exception: ', ''));
          }
        }
      } else {
        await _startUpdate(manifest);
      }
    }
  }

  Future<void> _startUpdate(AppVersionManifest manifest) async {
    if (_isDownloading) return;
    setState(() {
      _isDownloading = true;
      _errorMsg = null;
      _progress = 0.0;
    });

    try {
      final apkPath = await AppUpdateService.downloadAndVerifyApk(
        manifest,
        onProgress: (p) {
          if (mounted) {
            setState(() => _progress = p);
          }
        },
      );
      if (!mounted) return;
      setState(() {
        _isDownloading = false;
        _isReadyToInstall = true;
      });
      final res = await AppUpdateService.installApk(apkPath);
      if (res.type.name != 'done' && mounted) {
        setState(() {
          _errorMsg = 'Allow "Install unknown apps" and tap INSTALL: ${res.message}';
        });
      }
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isDownloading = false;
        _errorMsg = e.toString().replaceFirst('Exception: ', '');
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final manifest = _pendingManifest;
    final showMandatory = manifest != null && manifest.updateAvailable && manifest.isMandatory;
    final showOptionalBanner =
        manifest != null && manifest.updateAvailable && !manifest.isMandatory && !_dismissedOptional;

    return Stack(
      children: [
        AbsorbPointer(
          absorbing: showMandatory,
          child: widget.child,
        ),
        if (showOptionalBanner)
          Positioned(
            left: 12,
            right: 12,
            bottom: 76,
            child: Material(
              color: Colors.transparent,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                decoration: BoxDecoration(
                  color: HunterTheme.surface,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: HunterTheme.cyan.withValues(alpha: 0.7)),
                  boxShadow: [
                    BoxShadow(
                      color: HunterTheme.cyan.withValues(alpha: 0.2),
                      blurRadius: 14,
                    ),
                  ],
                ),
                child: Row(
                  children: [
                    Icon(Icons.system_update_rounded, color: HunterTheme.cyan, size: 22),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            'System Patch v${manifest.latestVersion} Ready',
                            style: TextStyle(
                              color: HunterTheme.textPrimary,
                              fontWeight: FontWeight.bold,
                              fontSize: 13,
                            ),
                          ),
                          Text(
                            _isDownloading
                                ? 'Downloading ${(100 * _progress).toStringAsFixed(0)}%...'
                                : _isReadyToInstall
                                    ? 'Pre-downloaded & verified. Tap to install.'
                                    : 'New APK available.',
                            style: TextStyle(color: HunterTheme.textMuted, fontSize: 11),
                          ),
                        ],
                      ),
                    ),
                    TextButton(
                      onPressed: () => setState(() => _dismissedOptional = true),
                      child: Text('LATER', style: TextStyle(color: HunterTheme.textMuted, fontSize: 11)),
                    ),
                    ElevatedButton(
                      onPressed: _isDownloading ? null : () => _startUpdate(manifest),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: HunterTheme.cyan,
                        foregroundColor: Colors.black,
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      ),
                      child: Text(
                        _isReadyToInstall ? 'INSTALL' : 'UPDATE',
                        style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 11),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        if (showMandatory)
          Positioned.fill(
            child: PopScope(
              canPop: false,
              child: Material(
                color: HunterTheme.abyss.withValues(alpha: 0.97),
                child: SafeArea(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Container(
                          width: 84,
                          height: 84,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: HunterTheme.gold.withValues(alpha: 0.14),
                            border: Border.all(color: HunterTheme.gold, width: 2),
                          ),
                          child: Icon(Icons.system_update_rounded, color: HunterTheme.gold, size: 42),
                        ),
                        const SizedBox(height: 20),
                        Text(
                          'SYSTEM PATCH REQUIRED',
                          style: TextStyle(
                            color: HunterTheme.gold,
                            fontWeight: FontWeight.w900,
                            fontSize: 20,
                            letterSpacing: 2,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          'Version ${manifest.latestVersion} (Build ${manifest.latestBuildNumber}) is mandatory to continue.',
                          textAlign: TextAlign.center,
                          style: TextStyle(color: HunterTheme.textPrimary, fontSize: 14),
                        ),
                        if (manifest.patchNotes.isNotEmpty) ...[
                          const SizedBox(height: 18),
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: HunterTheme.surface,
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(color: HunterTheme.surfaceLight),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: manifest.patchNotes
                                  .map(
                                    (n) => Padding(
                                      padding: const EdgeInsets.only(bottom: 6),
                                      child: Text(
                                        '• $n',
                                        style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5),
                                      ),
                                    ),
                                  )
                                  .toList(),
                            ),
                          ),
                        ],
                        const SizedBox(height: 24),
                        if (_isDownloading) ...[
                          LinearProgressIndicator(
                            value: _progress > 0 ? _progress : null,
                            color: HunterTheme.gold,
                            backgroundColor: HunterTheme.surfaceLight,
                          ),
                          const SizedBox(height: 8),
                          Text(
                            'Downloading & verifying SHA-256 (${(100 * _progress).toStringAsFixed(0)}%)...',
                            style: TextStyle(color: HunterTheme.textMuted, fontSize: 12),
                          ),
                        ],
                        if (_errorMsg != null) ...[
                          const SizedBox(height: 10),
                          Text(
                            _errorMsg!,
                            textAlign: TextAlign.center,
                            style: TextStyle(color: HunterTheme.crimson, fontSize: 12),
                          ),
                        ],
                        const SizedBox(height: 18),
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton.icon(
                            onPressed: _isDownloading ? null : () => _startUpdate(manifest),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: HunterTheme.gold,
                              foregroundColor: Colors.black,
                              padding: const EdgeInsets.symmetric(vertical: 15),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                            ),
                            icon: const Icon(Icons.download_for_offline_rounded),
                            label: Text(
                              _isDownloading
                                  ? 'DOWNLOADING PATCH...'
                                  : _isReadyToInstall
                                      ? 'INSTALL PRE-DOWNLOADED PATCH'
                                      : 'DOWNLOAD & INSTALL UPDATE',
                              style: const TextStyle(fontWeight: FontWeight.w900, letterSpacing: 1),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }
}
