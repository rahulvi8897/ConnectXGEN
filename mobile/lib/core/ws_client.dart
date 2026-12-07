import 'dart:async';
import 'dart:convert';

import 'package:web_socket_channel/web_socket_channel.dart';

import 'app_config.dart';

class ChatSocket {
  ChatSocket();

  final StreamController<Map<String, dynamic>> _events =
      StreamController<Map<String, dynamic>>.broadcast();
  final Set<String> _joined = <String>{};

  WebSocketChannel? _channel;
  StreamSubscription<dynamic>? _subscription;
  Timer? _reconnectTimer;
  String? _token;
  bool _closed = false;
  bool _connecting = false;

  Stream<Map<String, dynamic>> get events => _events.stream;

  bool get isConnected => _channel != null;

  Future<void> connect(String token) async {
    _token = token;
    _closed = false;
    await _open();
  }

  Future<void> _open() async {
    if (_closed || _connecting || _token == null) return;
    _connecting = true;
    try {
      final uri = Uri.parse('${AppConfig.wsBase}/chat/?token=$_token');
      final channel = WebSocketChannel.connect(uri);
      await channel.ready;
      _channel = channel;
      _subscription = channel.stream.listen(
        (event) {
          try {
            final decoded = jsonDecode(event.toString());
            if (decoded is Map<String, dynamic>) {
              _events.add(decoded);
            } else if (decoded is Map) {
              _events.add(decoded.map((key, value) => MapEntry(key.toString(), value)));
            }
          } catch (_) {
            // Ignore malformed frames.
          }
        },
        onError: (_) => _scheduleReconnect(),
        onDone: _scheduleReconnect,
        cancelOnError: true,
      );
      for (final id in _joined) {
        _send({'type': 'join_conversation', 'conversation_id': id});
      }
    } catch (_) {
      _scheduleReconnect();
    } finally {
      _connecting = false;
    }
  }

  void _scheduleReconnect() {
    _channel = null;
    _subscription?.cancel();
    _subscription = null;
    if (_closed) return;
    _reconnectTimer?.cancel();
    _reconnectTimer = Timer(const Duration(seconds: 3), () => _open());
  }

  void _send(Map<String, dynamic> payload) {
    try {
      _channel?.sink.add(jsonEncode(payload));
    } catch (_) {
      _scheduleReconnect();
    }
  }

  void join(String conversationId) {
    _joined.add(conversationId);
    _send({'type': 'join_conversation', 'conversation_id': conversationId});
  }

  void leave(String conversationId) {
    _joined.remove(conversationId);
    _send({'type': 'leave_conversation', 'conversation_id': conversationId});
  }

  void typing(String conversationId, bool isTyping) {
    _send({
      'type': 'typing',
      'conversation_id': conversationId,
      'is_typing': isTyping,
    });
  }

  void ping() => _send({'type': 'ping'});

  Future<void> dispose() async {
    _closed = true;
    _reconnectTimer?.cancel();
    await _subscription?.cancel();
    await _channel?.sink.close();
    await _events.close();
  }
}
