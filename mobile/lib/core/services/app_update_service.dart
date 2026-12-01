import 'dart:io';
import 'package:crypto/crypto.dart';
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:open_filex/open_filex.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:path_provider/path_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../api/api_client.dart';
import '../api/api_endpoints.dart';

class AppVersionManifest {
  final bool updateAvailable;
  final bool isMandatory;
  final String latestVersion;
  final int latestBuildNumber;
  final String downloadUrl;
  final String sha256;
  final List<String> patchNotes;

  const AppVersionManifest({
    required this.updateAvailable,
    required this.isMandatory,
    required this.latestVersion,
    required this.latestBuildNumber,
    required this.downloadUrl,
    required this.sha256,
    required this.patchNotes,
  });

  factory AppVersionManifest.fromJson(Map<String, dynamic> json) {
    final notesRaw = json['patchNotes'];
    final notes = notesRaw is List
        ? notesRaw.map((e) => e.toString()).toList()
        : <String>[];

    return AppVersionManifest(
      updateAvailable: json['updateAvailable'] == true,
      isMandatory: json['isMandatory'] == true,
      latestVersion: (json['latestVersion'] ?? '1.0.0').toString(),
      latestBuildNumber: int.tryParse('${json['latestBuildNumber'] ?? 1}') ?? 1,
      downloadUrl: (json['downloadUrl'] ?? '').toString(),
      sha256: (json['sha256'] ?? '').toString().toLowerCase(),
      patchNotes: notes,
    );
  }
}

class AppUpdateService {
  static const String _prefApkPath = 'cached_update_apk_path';
  static const String _prefApkBuild = 'cached_update_apk_build';
  static const String _prefApkSha = 'cached_update_apk_sha256';

  static Future<AppVersionManifest?> checkForUpdate() async {
    try {
      final info = await PackageInfo.fromPlatform();
      final buildNumber = int.tryParse(info.buildNumber) ?? 1;

      final dio = await ApiClient.getInstance();
      final res = await dio.get(
        ApiEndpoints.appVersion,
        queryParameters: {
          'version': info.version,
          'buildNumber': buildNumber,
        },
      );

      if (res.data is Map<String, dynamic>) {
        return AppVersionManifest.fromJson(res.data as Map<String, dynamic>);
      }
      return null;
    } catch (e) {
      debugPrint('[AppUpdateService] Version check failed: $e');
      return null;
    }
  }

  static Future<String?> getCachedApkIfReady(AppVersionManifest manifest) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final cachedPath = prefs.getString(_prefApkPath);
      final cachedBuild = prefs.getInt(_prefApkBuild);
      final cachedSha = prefs.getString(_prefApkSha);

      if (cachedPath == null ||
          cachedBuild != manifest.latestBuildNumber ||
          cachedSha != manifest.sha256.toLowerCase()) {
        return null;
      }

      final file = File(cachedPath);
      if (await file.exists()) {
        return cachedPath;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  static Future<String> downloadAndVerifyApk(
    AppVersionManifest manifest, {
    void Function(double progress)? onProgress,
  }) async {
    if (manifest.downloadUrl.isEmpty) {
      throw Exception('Missing APK download URL');
    }

    final existing = await getCachedApkIfReady(manifest);
    if (existing != null) {
      onProgress?.call(1.0);
      return existing;
    }

    final dir = await getTemporaryDirectory();
    final targetPath = '${dir.path}/ascension_patch_${manifest.latestBuildNumber}.apk';
    final file = File(targetPath);
    if (await file.exists()) {
      await file.delete();
    }

    final downloadDio = Dio(
      BaseOptions(
        connectTimeout: const Duration(seconds: 20),
        receiveTimeout: const Duration(minutes: 5),
      ),
    );

    await downloadDio.download(
      manifest.downloadUrl,
      targetPath,
      onReceiveProgress: (received, total) {
        if (total > 0) {
          onProgress?.call(received / total);
        }
      },
    );

    if (manifest.sha256.isNotEmpty) {
      final bytes = await file.readAsBytes();
      final digest = sha256.convert(bytes).toString().toLowerCase();
      if (digest != manifest.sha256.toLowerCase()) {
        await file.delete();
        throw Exception('APK SHA-256 verification failed');
      }
    }

    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_prefApkPath, targetPath);
    await prefs.setInt(_prefApkBuild, manifest.latestBuildNumber);
    await prefs.setString(_prefApkSha, manifest.sha256.toLowerCase());

    return targetPath;
  }

  static Future<OpenResult> installApk(String apkPath) {
    return OpenFilex.open(
      apkPath,
      type: 'application/vnd.android.package-archive',
    );
  }
}
