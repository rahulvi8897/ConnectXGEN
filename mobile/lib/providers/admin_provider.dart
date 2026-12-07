import 'package:flutter/foundation.dart';

import '../core/api_client.dart';
import '../models/models.dart';

class AdminProvider extends ChangeNotifier {
  AdminProvider() : _api = ApiClient.instance;

  final ApiClient _api;

  Map<String, dynamic> overview = {};
  List<AdminUser> users = [];
  List<LoginActivity> loginActivity = [];
  List<Map<String, dynamic>> auditLogs = [];
  bool loading = false;
  String? error;

  Future<void> loadAll() async {
    loading = true;
    error = null;
    notifyListeners();
    try {
      final results = await Future.wait([
        _api.get('/admin/overview/'),
        _api.get('/admin/users/'),
        _api.get('/admin/login-activity/'),
        _api.get('/admin/audit-logs/'),
      ]);
      overview = asMap(results[0]);
      users = asList(asMap(results[1])['results']).map((item) => AdminUser.fromJson(item)).toList();
      loginActivity = asList(asMap(results[2])['results'])
          .map((item) => LoginActivity.fromJson(item))
          .toList();
      auditLogs = asList(asMap(results[3])['results']).map((item) => asMap(item)).toList();
    } catch (e) {
      error = e is ApiException ? e.message : 'Could not load admin data.';
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  Future<void> updateUser(int userId, Map<String, dynamic> changes) async {
    try {
      final data = await _api.patch('/admin/users/$userId/', body: changes);
      final updated = AdminUser.fromJson(data);
      final index = users.indexWhere((user) => user.id == userId);
      if (index != -1) users[index] = updated;
      notifyListeners();
    } catch (e) {
      error = e is ApiException ? e.message : 'Could not update this user.';
      notifyListeners();
      rethrow;
    }
  }
}
