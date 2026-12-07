import 'package:flutter/material.dart';

class CxgColors {
  static const green950 = Color(0xFF04110D);
  static const green900 = Color(0xFF064E3B);
  static const green700 = Color(0xFF0E7C5A);
  static const green500 = Color(0xFF12B886);
  static const green300 = Color(0xFF6EE7B7);
  static const green100 = Color(0xFFD1FAE5);
  static const mint = Color(0xFFF4FBF8);
  static const ink = Color(0xFF0F2E27);
  static const muted = Color(0xFF5A746D);

  static const gradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFF064E3B), Color(0xFF0E7C5A), Color(0xFF12B886)],
  );

  static const softGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFFF1FBF7), Color(0xFFE7F8F1), Color(0xFFDDF4EB)],
  );
}

class CxgTheme {
  const CxgTheme._();

  static ThemeData light() {
    final scheme = ColorScheme.fromSeed(
      seedColor: CxgColors.green700,
      primary: CxgColors.green700,
      secondary: CxgColors.green500,
      brightness: Brightness.light,
      surface: Colors.white,
    );
    return _base(scheme, false);
  }

  static ThemeData dark() {
    final scheme = ColorScheme.fromSeed(
      seedColor: CxgColors.green500,
      primary: CxgColors.green500,
      secondary: CxgColors.green300,
      brightness: Brightness.dark,
      surface: const Color(0xFF0B211A),
    );
    return _base(scheme, true);
  }

  static ThemeData _base(ColorScheme scheme, bool dark) {
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: dark ? const Color(0xFF06130F) : CxgColors.mint,
      appBarTheme: AppBarTheme(
        backgroundColor: dark ? const Color(0xFF0B211A) : Colors.white,
        foregroundColor: dark ? const Color(0xFFE7FBF4) : CxgColors.ink,
        elevation: 0,
        scrolledUnderElevation: 1,
        centerTitle: false,
        titleTextStyle: TextStyle(
          fontSize: 20,
          fontWeight: FontWeight.w800,
          letterSpacing: -0.4,
          color: dark ? const Color(0xFFE7FBF4) : CxgColors.ink,
        ),
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        color: dark ? const Color(0xFF0B211A) : Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        margin: EdgeInsets.zero,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: dark ? const Color(0xFF102A22) : Colors.white,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide.none,
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: dark ? const Color(0xFF1D3B31) : const Color(0xFFDCEFE7)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: scheme.primary, width: 1.6),
        ),
        prefixIconColor: scheme.primary,
        labelStyle: TextStyle(color: dark ? const Color(0xFF9DC4B9) : CxgColors.muted),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size.fromHeight(52),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          textStyle: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          textStyle: const TextStyle(fontWeight: FontWeight.w700),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        height: 72,
        backgroundColor: dark ? const Color(0xFF0B211A) : Colors.white,
        indicatorColor: dark ? const Color(0xFF123D2F) : CxgColors.green100,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return TextStyle(
            fontSize: 11,
            fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
            color: selected ? scheme.primary : (dark ? const Color(0xFF9DC4B9) : CxgColors.muted),
          );
        }),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return IconThemeData(
            size: 24,
            color: selected ? scheme.primary : (dark ? const Color(0xFF9DC4B9) : CxgColors.muted),
          );
        }),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: dark ? const Color(0xFF123D2F) : CxgColors.green100,
        side: BorderSide.none,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        labelStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 11),
      ),
      dividerTheme: DividerThemeData(
        color: dark ? const Color(0xFF153027) : const Color(0xFFDCEFE7),
        thickness: 1,
        space: 1,
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      ),
      dialogTheme: DialogThemeData(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
      ),
    );
  }
}
