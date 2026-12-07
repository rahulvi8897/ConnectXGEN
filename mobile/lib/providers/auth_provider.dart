import 'package:flutter/foundation.dart';

import '../core/api_client.dart';
import '../models/models.dart';

class AuthProvider extends ChangeNotifier {
  AuthProvider() : _api = ApiClient.instance;

  final ApiClient _api;

  AppUser? user;
  bool initializing = true;
  bool busy = false;
  String? error;

  bool get isAuthenticated => user != null && _api.hasSession;

  Future<void> bootstrap() async {
    initializing = true;
    notifyListeners();
    try {
      await _api.init();
      if (_api.hasSession) {
        final data = await _api.get('/users/me/');
        user = AppUser.fromJson(data);
      }
    } catch (_) {
      await _api.clearTokens();
      user = null;
    } finally {
      initializing = false;
      notifyListeners();
    }
  }

  Future<bool> login(String username, String password) async {
    busy = true;
    error = null;
    notifyListeners();
    try {
      final data = asMap(await _api.post('/auth/login/', body: {
        'username': username.trim(),
        'password': password,
      }));
      final access = asString(data['access']);
      final refresh = asString(data['refresh']);
      if (access.isEmpty) throw ApiException('Login response did not include a token.');
      await _api.setTokens(access: access, refresh: refresh);
      user = AppUser.fromJson(data['user']);
      return true;
    } catch (e) {
      error = e is ApiException ? e.message : 'Unable to sign in. Check your connection.';
      return false;
    } finally {
      busy = false;
      notifyListeners();
    }
  }

  Future<bool> register({
    required String username,
    required String email,
    required String password,
    required String confirmPassword,
  }) async {
    busy = true;
    error = null;
    notifyListeners();
    try {
      final data = asMap(await _api.post('/auth/register/', body: {
        'username': username.trim(),
        'email': email.trim(),
        'password': password,
        'password_confirm': confirmPassword,
      }));
      final access = asString(data['access']);
      final refresh = asString(data['refresh']);
      await _api.setTokens(access: access, refresh: refresh);
      user = AppUser.fromJson(data['user']);
      return true;
    } catch (e) {
      error = e is ApiException ? e.message : 'Unable to create your account.';
      return false;
    } finally {
      busy = false;
      notifyListeners();
    }
  }

  Future<bool> updateProfile(Map<String, dynamic> payload) async {
    try {
      final data = await _api.patch('/users/me/', body: payload);
      user = AppUser.fromJson(data);
      notifyListeners();
      return true;
    } catch (e) {
      error = e is ApiException ? e.message : 'Could not update your profile.';
      notifyListeners();
      return false;
    }
  }

  Future<void> refreshProfile() async {
    try {
      final data = await _api.get('/users/me/');
      user = AppUser.fromJson(data);
      notifyListeners();
    } catch (_) {
      // profile refresh is best-effort
    }
  }

  Future<void> logout() async {
    busy = true;
    notifyListeners();
    try {
      final refresh = _api.refreshToken;
      if (refresh != null) {
        await _api.post('/auth/logout/', body: {'refresh': refresh});
      }
    } catch (_) {
      // local logout still proceeds
    } finally {
      await _api.clearTokens();
      user = null;
      busy = false;
      notifyListeners();
    }
  }

  void clearError() {
    error = null;
    notifyListeners();
  }
}
