import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

enum HunterThemeId {
  systemAbyss,
  crimsonGate,
  emeraldCitadel,
  cobaltStriker,
  obsidianAmber,
  shadowMonarch,
  solarSovereign,
  arcticFrost,
  cyberpunkNeon,
  abyssalVoid,
  bloodmoonEclipse,
  aetherEmerald,
  phantomGold,
}

enum HunterFontId {
  monarchSans,
  cyberRajdhani,
  tacticalGrotesk,
  terminalMono,
}

class HunterPalette {
  final String name;
  final String subtitle;
  final Color abyss;
  final Color surface;
  final Color surfaceLight;
  final Color cyan; // Primary accent
  final Color cyanLight;
  final Color purple; // Secondary accent
  final Color gold;
  final Color crimson;
  final Color emerald;
  final Color emeraldLight;
  final Color textPrimary;
  final Color textMuted;

  const HunterPalette({
    required this.name,
    required this.subtitle,
    required this.abyss,
    required this.surface,
    required this.surfaceLight,
    required this.cyan,
    required this.cyanLight,
    required this.purple,
    required this.gold,
    required this.crimson,
    required this.emerald,
    required this.emeraldLight,
    required this.textPrimary,
    required this.textMuted,
  });
}

class HunterTheme {
  // Palettes
  static const HunterPalette systemAbyssPalette = HunterPalette(
    name: 'System Blue',
    subtitle: 'Solo Leveling Monarch HUD (Electric Sky Cyan)',
    abyss: Color(0xFF050B14),
    surface: Color(0xFF0B1422),
    surfaceLight: Color(0xFF182942),
    cyan: Color(0xFF38BDF8),
    cyanLight: Color(0xFF7DD3FC),
    purple: Color(0xFF3B82F6),
    gold: Color(0xFFEAB308),
    crimson: Color(0xFFEF4444),
    emerald: Color(0xFF22C55E),
    emeraldLight: Color(0xFF4ADE80),
    textPrimary: Color(0xFFF8FAFC),
    textMuted: Color(0xFF94A3B8),
  );

  static const HunterPalette crimsonGatePalette = HunterPalette(
    name: 'Red Gate Survival',
    subtitle: 'Bloodstone Obsidian & Red Gate Alert',
    abyss: Color(0xFF0D0406),
    surface: Color(0xFF1A0B10),
    surfaceLight: Color(0xFF2D141C),
    cyan: Color(0xFFEF4444), // Primary is Crimson/Rose
    cyanLight: Color(0xFFFB7185),
    purple: Color(0xFFD946EF), // Fuchsia / Purple accent
    gold: Color(0xFFF59E0B),
    crimson: Color(0xFFE11D48),
    emerald: Color(0xFF10B981),
    emeraldLight: Color(0xFF34D399),
    textPrimary: Color(0xFFFFF1F2),
    textMuted: Color(0xFFD1A3AC),
  );

  static const HunterPalette emeraldCitadelPalette = HunterPalette(
    name: 'Cartenon Temple',
    subtitle: 'Ancient Basalt Stone & Runic Emerald Flame',
    abyss: Color(0xFF040D09),
    surface: Color(0xFF0A1C14),
    surfaceLight: Color(0xFF132F23),
    cyan: Color(0xFF10B981), // Primary is Emerald
    cyanLight: Color(0xFF34D399),
    purple: Color(0xFF06B6D4), // Cyan accent
    gold: Color(0xFFF59E0B),
    crimson: Color(0xFFEF4444),
    emerald: Color(0xFF10B981),
    emeraldLight: Color(0xFF34D399),
    textPrimary: Color(0xFFF0FDF4),
    textMuted: Color(0xFF86A594),
  );

  static const HunterPalette shadowMonarchPalette = HunterPalette(
    name: 'Shadow Monarch',
    subtitle: 'Violet Obsidian & Sung Jin-Woo Shadow Aura',
    abyss: Color(0xFF06040D),
    surface: Color(0xFF120C24),
    surfaceLight: Color(0xFF211640),
    cyan: Color(0xFFA855F7),
    cyanLight: Color(0xFFD8B4FE),
    purple: Color(0xFF7C3AED),
    gold: Color(0xFFFACC15),
    crimson: Color(0xFFF43F5E),
    emerald: Color(0xFF10B981),
    emeraldLight: Color(0xFF34D399),
    textPrimary: Color(0xFFFAF5FF),
    textMuted: Color(0xFFA78BFA),
  );

  static const HunterPalette solarSovereignPalette = HunterPalette(
    name: 'Solar Sovereign',
    subtitle: 'Imperial Charcoal & Molten Gold Crown',
    abyss: Color(0xFF0A0804),
    surface: Color(0xFF17130A),
    surfaceLight: Color(0xFF292212),
    cyan: Color(0xFFF59E0B),
    cyanLight: Color(0xFFFDE047),
    purple: Color(0xFFEA580C),
    gold: Color(0xFFFACC15),
    crimson: Color(0xFFEF4444),
    emerald: Color(0xFF10B981),
    emeraldLight: Color(0xFF34D399),
    textPrimary: Color(0xFFFFFBEB),
    textMuted: Color(0xFFD6B980),
  );

  static const HunterPalette arcticFrostPalette = HunterPalette(
    name: 'Frost Monarch',
    subtitle: 'Glacial Midnight & Sub-Zero Ice Prism',
    abyss: Color(0xFF030A12),
    surface: Color(0xFF0A1929),
    surfaceLight: Color(0xFF132D46),
    cyan: Color(0xFF38BDF8),
    cyanLight: Color(0xFFBAE6FD),
    purple: Color(0xFF818CF8),
    gold: Color(0xFFFBBF24),
    crimson: Color(0xFFFB7185),
    emerald: Color(0xFF2DD4BF),
    emeraldLight: Color(0xFF5EEAD4),
    textPrimary: Color(0xFFF0F9FF),
    textMuted: Color(0xFF93C5FD),
  );

  static const HunterPalette cyberpunkNeonPalette = HunterPalette(
    name: 'Cyberpunk Neon',
    subtitle: 'Ultraviolet Grid & Hyper Magenta Surge',
    abyss: Color(0xFF08020F),
    surface: Color(0xFF160726),
    surfaceLight: Color(0xFF290E42),
    cyan: Color(0xFFEC4899),
    cyanLight: Color(0xFFF9A8D4),
    purple: Color(0xFF06B6D4),
    gold: Color(0xFFFDE047),
    crimson: Color(0xFFFF2A5F),
    emerald: Color(0xFF22D3EE),
    emeraldLight: Color(0xFF67E8F9),
    textPrimary: Color(0xFFFDF2F8),
    textMuted: Color(0xFFC084FC),
  );

  static const HunterPalette abyssalVoidPalette = HunterPalette(
    name: 'Void Emperor',
    subtitle: 'Pure OLED Pitch Black & Platinum Steel',
    abyss: Color(0xFF000000),
    surface: Color(0xFF0D0D10),
    surfaceLight: Color(0xFF1C1C22),
    cyan: Color(0xFFE2E8F0),
    cyanLight: Color(0xFFFFFFFF),
    purple: Color(0xFF64748B),
    gold: Color(0xFFFACC15),
    crimson: Color(0xFFF87171),
    emerald: Color(0xFF34D399),
    emeraldLight: Color(0xFF6EE7B7),
    textPrimary: Color(0xFFFFFFFF),
    textMuted: Color(0xFF94A3B8),
  );

  static const HunterPalette bloodmoonEclipsePalette = HunterPalette(
    name: 'Bloodmoon Eclipse',
    subtitle: 'Deep Wine Obsidian & Crimson Amber',
    abyss: Color(0xFF0B0306),
    surface: Color(0xFF18080E),
    surfaceLight: Color(0xFF2B1019),
    cyan: Color(0xFFF43F5E),
    cyanLight: Color(0xFFFDA4AF),
    purple: Color(0xFFF59E0B),
    gold: Color(0xFFFBBF24),
    crimson: Color(0xFFE11D48),
    emerald: Color(0xFF10B981),
    emeraldLight: Color(0xFF34D399),
    textPrimary: Color(0xFFFFF1F2),
    textMuted: Color(0xFFD69EA9),
  );

  static const HunterPalette aetherEmeraldPalette = HunterPalette(
    name: 'Aether Emerald',
    subtitle: 'Matrix Jade & Carbon Black',
    abyss: Color(0xFF020B07),
    surface: Color(0xFF071A12),
    surfaceLight: Color(0xFF0E2E20),
    cyan: Color(0xFF22C55E),
    cyanLight: Color(0xFF86EFAC),
    purple: Color(0xFF14B8A6),
    gold: Color(0xFFFACC15),
    crimson: Color(0xFFEF4444),
    emerald: Color(0xFF22C55E),
    emeraldLight: Color(0xFF86EFAC),
    textPrimary: Color(0xFFF0FDF4),
    textMuted: Color(0xFF7BB897),
  );

  static const HunterPalette phantomGoldPalette = HunterPalette(
    name: 'Phantom Gold',
    subtitle: 'Matte Onyx & Champagne Gold',
    abyss: Color(0xFF070708),
    surface: Color(0xFF121215),
    surfaceLight: Color(0xFF222228),
    cyan: Color(0xFFFDE047),
    cyanLight: Color(0xFFFEF08A),
    purple: Color(0xFFD97706),
    gold: Color(0xFFFACC15),
    crimson: Color(0xFFEF4444),
    emerald: Color(0xFF10B981),
    emeraldLight: Color(0xFF34D399),
    textPrimary: Color(0xFFFAFAFA),
    textMuted: Color(0xFFA1A1AA),
  );

  static const HunterPalette cobaltStrikerPalette = HunterPalette(
    name: 'Cobalt Striker',
    subtitle: 'Starter Coin Theme (5 Coins)',
    abyss: Color(0xFF040914),
    surface: Color(0xFF0E172A),
    surfaceLight: Color(0xFF1E293B),
    cyan: Color(0xFF38BDF8),
    cyanLight: Color(0xFF7DD3FC),
    purple: Color(0xFF6366F1),
    gold: Color(0xFFFBBF24),
    crimson: Color(0xFFEF4444),
    emerald: Color(0xFF10B981),
    emeraldLight: Color(0xFF34D399),
    textPrimary: Color(0xFFF8FAFC),
    textMuted: Color(0xFF94A3B8),
  );

  static const HunterPalette obsidianAmberPalette = HunterPalette(
    name: 'Obsidian Amber',
    subtitle: 'Starter Coin Theme (5 Coins)',
    abyss: Color(0xFF090806),
    surface: Color(0xFF17130E),
    surfaceLight: Color(0xFF292118),
    cyan: Color(0xFFF59E0B),
    cyanLight: Color(0xFFFCD34D),
    purple: Color(0xFFFB923C),
    gold: Color(0xFFFDE047),
    crimson: Color(0xFFEF4444),
    emerald: Color(0xFF10B981),
    emeraldLight: Color(0xFF34D399),
    textPrimary: Color(0xFFFFFBEB),
    textMuted: Color(0xFFA8A29E),
  );

  static const List<HunterThemeId> freeThemes = [
    HunterThemeId.systemAbyss,
    HunterThemeId.crimsonGate,
    HunterThemeId.emeraldCitadel,
  ];

  static const List<HunterThemeId> coinStarterThemes = [
    HunterThemeId.cobaltStriker,
    HunterThemeId.obsidianAmber,
  ];

  static const List<HunterThemeId> storeThemes = [
    HunterThemeId.shadowMonarch,
    HunterThemeId.solarSovereign,
    HunterThemeId.arcticFrost,
    HunterThemeId.cyberpunkNeon,
    HunterThemeId.abyssalVoid,
    HunterThemeId.bloodmoonEclipse,
    HunterThemeId.aetherEmerald,
    HunterThemeId.phantomGold,
  ];

  // Active theme & font runtime pointers
  static HunterPalette _active = systemAbyssPalette;
  static HunterThemeId _activeThemeId = HunterThemeId.systemAbyss;
  static HunterFontId _activeFontId = HunterFontId.monarchSans;

  static HunterThemeId get activeThemeId => _activeThemeId;
  static HunterFontId get activeFontId => _activeFontId;
  static HunterPalette get activePalette => _active;

  static void applyAppearance(HunterThemeId themeId, HunterFontId fontId) {
    _activeThemeId = themeId;
    _activeFontId = fontId;
    _active = paletteFor(themeId);
  }

  // Reactive color getters
  static Color get abyss => _active.abyss;
  static Color get surface => _active.surface;
  static Color get surfaceLight => _active.surfaceLight;
  static Color get cyan => _active.cyan;
  static Color get cyanLight => _active.cyanLight;
  static Color get purple => _active.purple;
  static Color get gold => _active.gold;
  static Color get crimson => _active.crimson;
  static Color get emerald => _active.emerald;
  static Color get emeraldLight => _active.emeraldLight;
  static Color get textPrimary => _active.textPrimary;
  static Color get textMuted => _active.textMuted;
  static Color get cardBorder => _active.surfaceLight;

  static TextStyle monarchWordmarkStyle({
    double fontSize = 26,
    FontWeight fontWeight = FontWeight.w700,
    Color? color,
    double letterSpacing = 1.6,
  }) {
    return GoogleFonts.cinzel(
      fontSize: fontSize,
      fontWeight: fontWeight,
      color: color ?? textPrimary,
      letterSpacing: letterSpacing,
    );
  }

  static ThemeData get darkTheme => buildTheme(_activeThemeId, _activeFontId);

  static String fontDisplayName(HunterFontId font) {
    switch (font) {
      case HunterFontId.monarchSans:
        return 'Monarch Sans';
      case HunterFontId.cyberRajdhani:
        return 'Cyber Rajdhani';
      case HunterFontId.tacticalGrotesk:
        return 'Space Grotesk';
      case HunterFontId.terminalMono:
        return 'JetBrains Mono';
    }
  }

  static String fontSubtitle(HunterFontId font) {
    switch (font) {
      case HunterFontId.monarchSans:
        return 'Plus Jakarta Sans + Cinzel System titles';
      case HunterFontId.cyberRajdhani:
        return 'System HUD + Orbitron titles';
      case HunterFontId.tacticalGrotesk:
        return 'Clean modern geometric sans';
      case HunterFontId.terminalMono:
        return 'Tactical monospace terminal';
    }
  }

  static HunterPalette paletteFor(HunterThemeId themeId) {
    switch (themeId) {
      case HunterThemeId.crimsonGate:
        return crimsonGatePalette;
      case HunterThemeId.emeraldCitadel:
        return emeraldCitadelPalette;
      case HunterThemeId.cobaltStriker:
        return cobaltStrikerPalette;
      case HunterThemeId.obsidianAmber:
        return obsidianAmberPalette;
      case HunterThemeId.shadowMonarch:
        return shadowMonarchPalette;
      case HunterThemeId.solarSovereign:
        return solarSovereignPalette;
      case HunterThemeId.arcticFrost:
        return arcticFrostPalette;
      case HunterThemeId.cyberpunkNeon:
        return cyberpunkNeonPalette;
      case HunterThemeId.abyssalVoid:
        return abyssalVoidPalette;
      case HunterThemeId.bloodmoonEclipse:
        return bloodmoonEclipsePalette;
      case HunterThemeId.aetherEmerald:
        return aetherEmeraldPalette;
      case HunterThemeId.phantomGold:
        return phantomGoldPalette;
      case HunterThemeId.systemAbyss:
        return systemAbyssPalette;
    }
  }

  static TextStyle baseTextStyle(
    HunterFontId font, {
    bool isDisplay = false,
    double? fontSize,
    FontWeight? fontWeight,
    Color? color,
    double? letterSpacing,
  }) {
    return _themedStyle(
      font,
      isDisplay: isDisplay,
      fontSize: fontSize,
      fontWeight: fontWeight,
      color: color,
      letterSpacing: letterSpacing,
    );
  }

  static TextStyle _themedStyle(
    HunterFontId font, {
    bool isDisplay = false,
    double? fontSize,
    FontWeight? fontWeight,
    Color? color,
    double? letterSpacing,
  }) {
    if (isDisplay && font == HunterFontId.cyberRajdhani) {
      return GoogleFonts.orbitron(
        fontSize: fontSize,
        fontWeight: fontWeight,
        color: color,
        letterSpacing: letterSpacing,
      );
    }
    switch (font) {
      case HunterFontId.monarchSans:
        return GoogleFonts.plusJakartaSans(
          fontSize: fontSize,
          fontWeight: fontWeight,
          color: color,
          letterSpacing: letterSpacing,
        );
      case HunterFontId.tacticalGrotesk:
        return GoogleFonts.spaceGrotesk(
          fontSize: fontSize,
          fontWeight: fontWeight,
          color: color,
          letterSpacing: letterSpacing,
        );
      case HunterFontId.terminalMono:
        return GoogleFonts.jetBrainsMono(
          fontSize: fontSize,
          fontWeight: fontWeight,
          color: color,
          letterSpacing: letterSpacing,
        );
      case HunterFontId.cyberRajdhani:
        return GoogleFonts.rajdhani(
          fontSize: fontSize,
          fontWeight: fontWeight,
          color: color,
          letterSpacing: letterSpacing,
        );
    }
  }

  static TextTheme _buildTextTheme(
    HunterFontId font,
    HunterPalette palette,
    Brightness brightness,
  ) {
    final baseDark = ThemeData(brightness: brightness).textTheme;
    final TextTheme familyTheme;
    switch (font) {
      case HunterFontId.monarchSans:
        familyTheme = GoogleFonts.plusJakartaSansTextTheme(baseDark);
        break;
      case HunterFontId.tacticalGrotesk:
        familyTheme = GoogleFonts.spaceGroteskTextTheme(baseDark);
        break;
      case HunterFontId.terminalMono:
        familyTheme = GoogleFonts.jetBrainsMonoTextTheme(baseDark);
        break;
      case HunterFontId.cyberRajdhani:
        familyTheme = GoogleFonts.rajdhaniTextTheme(baseDark);
        break;
    }

    return familyTheme
        .apply(
          bodyColor: palette.textPrimary,
          displayColor: palette.textPrimary,
        )
        .copyWith(
          displayLarge: _themedStyle(
            font,
            isDisplay: true,
            fontSize: 32,
            fontWeight: FontWeight.bold,
            color: palette.textPrimary,
            letterSpacing: 1.5,
          ),
          displayMedium: _themedStyle(
            font,
            isDisplay: true,
            fontSize: 28,
            fontWeight: FontWeight.bold,
            color: palette.textPrimary,
            letterSpacing: 1.2,
          ),
          displaySmall: _themedStyle(
            font,
            isDisplay: true,
            fontSize: 24,
            fontWeight: FontWeight.bold,
            color: palette.textPrimary,
            letterSpacing: 1.0,
          ),
          headlineLarge: _themedStyle(
            font,
            fontSize: 22,
            fontWeight: FontWeight.w700,
            color: palette.textPrimary,
            letterSpacing: 0.8,
          ),
          headlineMedium: _themedStyle(
            font,
            fontSize: 20,
            fontWeight: FontWeight.w700,
            color: palette.textPrimary,
            letterSpacing: 0.6,
          ),
          headlineSmall: _themedStyle(
            font,
            fontSize: 18,
            fontWeight: FontWeight.w600,
            color: palette.textPrimary,
          ),
          titleLarge: _themedStyle(
            font,
            fontSize: 18,
            fontWeight: FontWeight.w700,
            color: palette.textPrimary,
            letterSpacing: 0.8,
          ),
          titleMedium: _themedStyle(
            font,
            fontSize: 16,
            fontWeight: FontWeight.w600,
            color: palette.textPrimary,
          ),
          titleSmall: _themedStyle(
            font,
            fontSize: 14,
            fontWeight: FontWeight.w600,
            color: palette.textPrimary,
          ),
          bodyLarge: _themedStyle(
            font,
            fontSize: 16,
            fontWeight: FontWeight.w500,
            color: palette.textPrimary,
          ),
          bodyMedium: _themedStyle(
            font,
            fontSize: 14,
            fontWeight: FontWeight.normal,
            color: palette.textMuted,
          ),
          bodySmall: _themedStyle(
            font,
            fontSize: 12,
            fontWeight: FontWeight.normal,
            color: palette.textMuted,
          ),
          labelLarge: _themedStyle(
            font,
            fontSize: 14,
            fontWeight: FontWeight.w600,
            color: palette.textPrimary,
          ),
          labelMedium: _themedStyle(
            font,
            fontSize: 12,
            fontWeight: FontWeight.w500,
            color: palette.textMuted,
          ),
          labelSmall: _themedStyle(
            font,
            fontSize: 10,
            fontWeight: FontWeight.w500,
            color: palette.textMuted,
          ),
        );
  }

  static ThemeData buildTheme(HunterThemeId themeId, HunterFontId fontId) {
    final palette = paletteFor(themeId);
    final textTheme = _buildTextTheme(fontId, palette, Brightness.dark);
    final baseFontFamily = _themedStyle(fontId).fontFamily;

    return ThemeData(
      brightness: Brightness.dark,
      fontFamily: baseFontFamily,
      scaffoldBackgroundColor: palette.abyss,
      primaryColor: palette.cyan,
      canvasColor: palette.abyss,
      cardColor: palette.surface,
      dividerColor: palette.surfaceLight,
      colorScheme: ColorScheme.dark(
        primary: palette.cyan,
        secondary: palette.purple,
        surface: palette.surface,
        error: palette.crimson,
        onPrimary: Colors.black,
        onSurface: palette.textPrimary,
      ),
      textTheme: textTheme,
      appBarTheme: AppBarTheme(
        backgroundColor: palette.abyss,
        foregroundColor: palette.textPrimary,
        elevation: 0,
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: palette.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: BorderSide(color: palette.cyan.withValues(alpha: 0.35)),
        ),
      ),
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: palette.surface,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: palette.abyss,
        hintStyle: TextStyle(color: palette.textMuted),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: palette.surfaceLight),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: palette.cyan, width: 1.5),
        ),
      ),
      dividerTheme: DividerThemeData(
        color: palette.surfaceLight,
        thickness: 1,
      ),
      cardTheme: CardThemeData(
        color: palette.surface,
        elevation: 4,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: BorderSide(
            color: palette.cyan.withValues(alpha: 0.2),
            width: 1,
          ),
        ),
      ),
      bottomNavigationBarTheme: BottomNavigationBarThemeData(
        backgroundColor: palette.abyss,
        selectedItemColor: palette.cyan,
        unselectedItemColor: palette.textMuted,
        type: BottomNavigationBarType.fixed,
        elevation: 8,
      ),
    );
  }
}
