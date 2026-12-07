import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import 'app_config.dart';

class ApiException implements Exception {
  ApiException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  @override
  String toString() => message;
}

class SessionStore {
  static const _accessKey = 'cxg_access';
  static const _refreshKey = 'cxg_refresh';

  static Future<Map<String, String?>> load() async {
    final prefs = await SharedPreferences.getInstance();
    return {
      'access': prefs.getString(_accessKey),
      'refresh': prefs.getString(_refreshKey),
    };
  }

  static Future<void> save({String? access, String? refresh}) async {
    final prefs = await SharedPreferences.getInstance();
    if (access != null) await prefs.setString(_accessKey, access);
    if (refresh != null) await prefs.setString(_refreshKey, refresh);
  }

  static Future<void> clear() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_accessKey);
    await prefs.remove(_refreshKey);
  }
}

class ApiClient {
  ApiClient._();

  static final ApiClient instance = ApiClient._();

  String? accessToken;
  String? refreshToken;
  Future<bool>? _refreshing;

  bool get hasSession => accessToken != null && accessToken!.isNotEmpty;

  Future<void> init() async {
    final tokens = await SessionStore.load();
    accessToken = tokens['access'];
    refreshToken = tokens['refresh'];
  }

  Future<void> setTokens({required String access, String? refresh}) async {
    accessToken = access;
    if (refresh != null) refreshToken = refresh;
    await SessionStore.save(access: access, refresh: refresh);
  }

  Future<void> clearTokens() async {
    accessToken = null;
    refreshToken = null;
    await SessionStore.clear();
  }

  Uri _uri(String path, [Map<String, dynamic>? query]) {
    final cleaned = query?.entries
        .where((entry) => entry.value != null && entry.value.toString().isNotEmpty)
        .fold<Map<String, String>>({}, (map, entry) {
      map[entry.key] = entry.value.toString();
      return map;
    });
    return Uri.parse('${AppConfig.apiBase}$path').replace(
      queryParameters: (cleaned != null && cleaned.isNotEmpty) ? cleaned : null,
    );
  }

  Map<String, String> _headers({bool json = true}) {
    final headers = <String, String>{'Accept': 'application/json'};
    if (json) headers['Content-Type'] = 'application/json';
    if (hasSession) headers['Authorization'] = 'Bearer $accessToken';
    return headers;
  }

  dynamic _decode(http.Response response) {
    if (response.bodyBytes.isEmpty) return null;
    final text = utf8.decode(response.bodyBytes);
    try {
      return jsonDecode(text);
    } catch (_) {
      return text;
    }
  }

  String _errorMessage(dynamic data) {
    if (data is Map<String, dynamic>) {
      if (data['detail'] != null) return data['detail'].toString();
      if (data['message'] != null) return data['message'].toString();
      final parts = <String>[];
      data.forEach((key, value) {
        if (value is List) {
          parts.add('${key.replaceAll('_', ' ')}: ${value.join(', ')}');
        } else if (value is String) {
          parts.add('${key.replaceAll('_', ' ')}: $value');
        }
      });
      if (parts.isNotEmpty) return parts.join('\n');
    }
    if (data is String && data.trim().isNotEmpty) return data;
    return 'Something went wrong. Please try again.';
  }

  Future<http.Response> _send(
    String method,
    String path, {
    Map<String, dynamic>? query,
    Map<String, dynamic>? body,
    Uint8List? fileBytes,
    String? fileName,
    String? fileField,
    Map<String, String>? fields,
  }) async {
    final uri = _uri(path, query);
    final headers = _headers();

    if (fileBytes != null) {
      final request = http.MultipartRequest(method, uri);
      request.headers.addAll(_headers(json: false));
      if (fields != null) request.fields.addAll(fields);
      request.files.add(http.MultipartFile.fromBytes(
        fileField ?? 'file',
        fileBytes,
        filename: fileName ?? 'upload.bin',
      ));
      final streamed = await request.send();
      return http.Response.fromStream(streamed);
    }

    switch (method) {
      case 'POST':
        return http.post(uri, headers: headers, body: body == null ? null : jsonEncode(body));
      case 'PATCH':
        return http.patch(uri, headers: headers, body: body == null ? null : jsonEncode(body));
      case 'PUT':
        return http.put(uri, headers: headers, body: body == null ? null : jsonEncode(body));
      case 'DELETE':
        return http.delete(uri, headers: headers);
      default:
        return http.get(uri, headers: headers);
    }
  }

  Future<dynamic> request(
    String method,
    String path, {
    Map<String, dynamic>? query,
    Map<String, dynamic>? body,
    Uint8List? fileBytes,
    String? fileName,
    String? fileField,
    Map<String, String>? fields,
  }) async {
    var response = await _send(
      method,
      path,
      query: query,
      body: body,
      fileBytes: fileBytes,
      fileName: fileName,
      fileField: fileField,
      fields: fields,
    );

    final isAuthPath = path.startsWith('/auth/');
    if (response.statusCode == 401 && !isAuthPath && refreshToken != null) {
      final refreshed = await _refreshAccess();
      if (refreshed) {
        response = await _send(
          method,
          path,
          query: query,
          body: body,
          fileBytes: fileBytes,
          fileName: fileName,
          fileField: fileField,
          fields: fields,
        );
      }
    }

    final data = _decode(response);
    if (response.statusCode >= 200 && response.statusCode < 300) return data;
    if (response.statusCode == 401) {
      await clearTokens();
    }
    throw ApiException(_errorMessage(data), statusCode: response.statusCode);
  }

  Future<bool> _refreshAccess() async {
    if (_refreshing != null) return _refreshing!;
    _refreshing = () async {
      try {
        final response = await http.post(
          _uri('/auth/refresh/'),
          headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
          body: jsonEncode({'refresh': refreshToken}),
        );
        final data = _decode(response);
        if (response.statusCode >= 200 && response.statusCode < 300 && data is Map) {
          accessToken = data['access']?.toString();
          final newRefresh = data['refresh']?.toString();
          if (newRefresh != null) refreshToken = newRefresh;
          if (accessToken != null) {
            await SessionStore.save(access: accessToken, refresh: refreshToken);
            return true;
          }
        }
      } catch (_) {
        // fall through
      }
      await clearTokens();
      return false;
    }();
    try {
      return await _refreshing!;
    } finally {
      _refreshing = null;
    }
  }

  Future<dynamic> get(String path, {Map<String, dynamic>? query}) => request('GET', path, query: query);

  Future<dynamic> post(String path, {Map<String, dynamic>? body}) => request('POST', path, body: body);

  Future<dynamic> patch(String path, {Map<String, dynamic>? body}) => request('PATCH', path, body: body);

  Future<dynamic> delete(String path) => request('DELETE', path);

  Future<dynamic> upload(
    String path, {
    required Uint8List bytes,
    required String fileName,
    String fileField = 'file',
    Map<String, dynamic>? body,
  }) {
    final fields = <String, String>{};
    body?.forEach((key, value) {
      if (value != null) fields[key] = value.toString();
    });
    return request(
      'POST',
      path,
      fileBytes: bytes,
      fileName: fileName,
      fileField: fileField,
      fields: fields,
    );
  }
}
