import 'package:flutter/foundation.dart';

class AppConfig {
  const AppConfig._();

  static const String _apiOverride = String.fromEnvironment('API_BASE_URL');
  static const String _wsOverride = String.fromEnvironment('WS_BASE_URL');

  static String get _host {
    if (kIsWeb) return '127.0.0.1';
    return defaultTargetPlatform == TargetPlatform.android ? '10.0.2.2' : '127.0.0.1';
  }

  static String get apiBase {
    if (_apiOverride.isNotEmpty) return _apiOverride;
    return 'http://$_host:8000/api';
  }

  static String get wsBase {
    if (_wsOverride.isNotEmpty) return _wsOverride;
    return 'ws://$_host:8000/ws';
  }

  static String? fixMediaUrl(String? value) {
    if (value == null || value.isEmpty) return null;
    if (kIsWeb) return value;
    if (defaultTargetPlatform == TargetPlatform.android) {
      return value
          .replaceFirst('http://127.0.0.1:8000', 'http://10.0.2.2:8000')
          .replaceFirst('http://localhost:8000', 'http://10.0.2.2:8000')
          .replaceFirst('https://127.0.0.1:8000', 'https://10.0.2.2:8000');
    }
    return value;
  }
}
