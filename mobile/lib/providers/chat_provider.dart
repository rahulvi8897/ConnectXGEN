import 'dart:async';
import 'dart:typed_data';

import 'package:flutter/foundation.dart';

import '../core/api_client.dart';
import '../core/ws_client.dart';
import '../models/models.dart';

class ChatProvider extends ChangeNotifier {
  ChatProvider() : _api = ApiClient.instance;

  final ApiClient _api;
  ChatSocket socket = ChatSocket();

  int? currentUserId;

  List<Conversation> conversations = [];
  List<Conversation> archivedConversations = [];
  List<Contact> contacts = [];
  List<StatusItem> statuses = [];
  List<CallLogItem> calls = [];

  final Map<String, List<ChatMessage>> messages = {};
  final Map<String, bool> messagesLoading = {};
  final Map<String, Map<int, String>> typing = {};

  final Map<String, Timer> _typingTimers = {};
  StreamSubscription<Map<String, dynamic>>? _socketSubscription;

  bool loadingConversations = false;
  bool loadingContacts = false;
  bool loadingStatuses = false;
  bool loadingCalls = false;

  int get unreadTotal => conversations.fold(0, (sum, c) => sum + c.unreadCount);

  Future<void> init({required String token, required int userId}) async {
    currentUserId = userId;
    _socketSubscription ??= socket.events.listen(_handleSocketEvent);
    await socket.connect(token);
  }

  Future<void> reset() async {
    for (final timer in _typingTimers.values) {
      timer.cancel();
    }
    _typingTimers.clear();
    await _socketSubscription?.cancel();
    _socketSubscription = null;
    await socket.dispose();
    socket = ChatSocket();
    currentUserId = null;
    conversations = [];
    archivedConversations = [];
    contacts = [];
    statuses = [];
    calls = [];
    messages.clear();
    messagesLoading.clear();
    typing.clear();
    notifyListeners();
  }

  Future<void> disposeProvider() async {
    for (final timer in _typingTimers.values) {
      timer.cancel();
    }
    await _socketSubscription?.cancel();
    await socket.dispose();
  }

  Future<void> loadInitial() async {
    await Future.wait([
      loadConversations(),
      loadContacts(),
      loadStatuses(),
      loadCalls(),
    ]);
  }

  List<Conversation> get visibleConversations {
    final items = [...conversations];
    items.sort((a, b) {
      if (a.isPinned != b.isPinned) return a.isPinned ? -1 : 1;
      final aTime = a.lastMessageAt ?? a.createdAt;
      final bTime = b.lastMessageAt ?? b.createdAt;
      return (bTime ?? DateTime(1970)).compareTo(aTime ?? DateTime(1970));
    });
    return items;
  }

  Future<void> loadConversations({bool archived = false}) async {
    if (archived) {
      if (loadingConversations) return;
      loadingConversations = true;
      notifyListeners();
      try {
        final data = await _api.get('/chat/conversations/', query: {'archived': 'true'});
        archivedConversations = asList(asMap(data)['results'])
            .map((item) => Conversation.fromJson(item))
            .toList();
      } catch (_) {
        // keep previous data
      } finally {
        loadingConversations = false;
        notifyListeners();
      }
      return;
    }
    loadingConversations = true;
    notifyListeners();
    try {
      final data = await _api.get('/chat/conversations/');
      conversations = asList(asMap(data)['results'])
          .map((item) => Conversation.fromJson(item))
          .toList();
    } catch (e) {
      if (e is ApiException && e.statusCode == 401) rethrow;
    } finally {
      loadingConversations = false;
      notifyListeners();
    }
  }

  Future<void> loadMessages(String conversationId) async {
    messagesLoading[conversationId] = true;
    socket.join(conversationId);
    notifyListeners();
    try {
      final data = await _api.get('/chat/conversations/$conversationId/messages/');
      final results = asList(asMap(data)['results'])
          .map((item) => ChatMessage.fromJson(item))
          .toList();
      messages[conversationId] = results.reversed.toList();
      final last = messages[conversationId]?.last;
      if (last != null && !last.isViewOnce) {
        await markRead(conversationId, last.id);
      }
    } catch (_) {
      // keep existing messages
    } finally {
      messagesLoading[conversationId] = false;
      notifyListeners();
    }
  }

  Future<void> markRead(String conversationId, String messageId) async {
    try {
      await _api.post('/chat/conversations/$conversationId/messages/read/', body: {
        'up_to_message_id': messageId,
      });
      _updateConversation(conversationId, (c) => c.copyWith(unreadCount: 0));
    } catch (_) {
      // non-fatal
    }
  }

  Future<void> sendText(String conversationId, String text) async {
    final trimmed = text.trim();
    if (trimmed.isEmpty) return;
    final data = await _api.post('/chat/conversations/$conversationId/messages/', body: {
      'content': trimmed,
      'message_type': 'text',
    });
    final message = ChatMessage.fromJson(data);
    _upsertMessage(message);
    _updateConversation(conversationId, (c) => c.copyWith(
          lastMessage: message,
          lastMessageAt: message.createdAt ?? DateTime.now(),
        ));
    notifyListeners();
  }

  Future<void> sendMedia(
    String conversationId, {
    required Uint8List bytes,
    required String fileName,
    required String messageType,
    String caption = '',
  }) async {
    final data = await _api.upload(
      '/chat/conversations/$conversationId/messages/',
      bytes: bytes,
      fileName: fileName,
      body: {
        'message_type': messageType,
        'content': caption,
      },
    );
    final message = ChatMessage.fromJson(data);
    _upsertMessage(message);
    _updateConversation(conversationId, (c) => c.copyWith(
          lastMessage: message,
          lastMessageAt: message.createdAt ?? DateTime.now(),
        ));
    notifyListeners();
  }

  Future<void> setTyping(String conversationId, bool isTyping) async {
    socket.typing(conversationId, isTyping);
    _typingTimers[conversationId]?.cancel();
    if (isTyping) {
      _typingTimers[conversationId] = Timer(const Duration(seconds: 3), () {
        socket.typing(conversationId, false);
      });
    }
  }

  Future<Conversation> startDirect(int userId) async {
    final data = await _api.post('/chat/conversations/direct/', body: {'user_id': userId});
    final conversation = Conversation.fromJson(data);
    if (!conversations.any((c) => c.id == conversation.id)) {
      conversations.insert(0, conversation);
    }
    notifyListeners();
    return conversation;
  }

  Future<void> updatePreferences(String conversationId, Map<String, dynamic> payload) async {
    final data = await _api.post('/chat/conversations/$conversationId/preferences/', body: payload);
    final updated = Conversation.fromJson(data);
    conversations.removeWhere((c) => c.id == conversationId);
    archivedConversations.removeWhere((c) => c.id == conversationId);
    if (updated.isArchived) {
      archivedConversations.add(updated);
    } else {
      conversations.add(updated);
    }
    notifyListeners();
  }

  Future<void> clearChat(String conversationId) async {
    await _api.post('/chat/conversations/$conversationId/clear/');
    messages[conversationId] = [];
    notifyListeners();
  }

  Future<void> deleteForMe(String conversationId, String messageId) async {
    await _api.post('/chat/messages/$messageId/delete-for-me/');
    messages[conversationId]?.removeWhere((m) => m.id == messageId);
    notifyListeners();
  }

  Future<void> deleteForEveryone(String conversationId, String messageId) async {
    final data = await _api.post('/chat/messages/$messageId/delete-for-everyone/');
    _upsertMessage(ChatMessage.fromJson(data));
    notifyListeners();
  }

  Future<void> react(String messageId, String emoji) async {
    final data = await _api.post('/chat/messages/$messageId/react/', body: {'emoji': emoji});
    _upsertMessage(ChatMessage.fromJson(data));
    notifyListeners();
  }

  Future<void> loadContacts() async {
    loadingContacts = true;
    notifyListeners();
    try {
      final data = await _api.get('/contacts/');
      contacts = asList(asMap(data)['results']).map((item) => Contact.fromJson(item)).toList();
    } catch (_) {
      // keep previous
    } finally {
      loadingContacts = false;
      notifyListeners();
    }
  }

  Future<void> addContact(int userId) async {
    await _api.post('/contacts/', body: {'contact_user_id': userId});
    await loadContacts();
  }

  Future<void> toggleFavorite(Contact contact) async {
    await _api.post('/contacts/${contact.id}/favorite/');
    await loadContacts();
  }

  Future<void> loadStatuses() async {
    loadingStatuses = true;
    notifyListeners();
    try {
      final data = await _api.get('/status/');
      statuses = asList(asMap(data)['results']).map((item) => StatusItem.fromJson(item)).toList();
    } catch (_) {
      // keep previous
    } finally {
      loadingStatuses = false;
      notifyListeners();
    }
  }

  Future<void> markStatusViewed(String statusId) async {
    await _api.post('/status/$statusId/view/');
    final index = statuses.indexWhere((s) => s.id == statusId);
    if (index != -1) {
      final current = statuses[index];
      statuses[index] = StatusItem(
        id: current.id,
        user: current.user,
        statusType: current.statusType,
        text: current.text,
        image: current.image,
        backgroundColor: current.backgroundColor,
        createdAt: current.createdAt,
        viewCount: current.viewCount + 1,
        viewedByMe: true,
      );
      notifyListeners();
    }
  }

  Future<void> createTextStatus(String text, String backgroundColor) async {
    await _api.post('/status/', body: {
      'status_type': 'text',
      'text': text,
      'background_color': backgroundColor,
    });
    await loadStatuses();
  }

  Future<void> loadCalls() async {
    loadingCalls = true;
    notifyListeners();
    try {
      final data = await _api.get('/calls/');
      calls = asList(asMap(data)['results']).map((item) => CallLogItem.fromJson(item)).toList();
    } catch (_) {
      // keep previous
    } finally {
      loadingCalls = false;
      notifyListeners();
    }
  }

  Future<List<AppUser>> searchUsers(String query) async {
    final data = await _api.get('/users/search/', query: {'q': query});
    return asList(asMap(data)['results']).map((item) => AppUser.fromJson(item)).toList();
  }

  List<String> typingUsers(String conversationId) {
    final users = typing[conversationId];
    if (users == null) return [];
    return users.entries
        .where((entry) => entry.key != currentUserId)
        .map((entry) => entry.value)
        .toList();
  }

  void _upsertMessage(ChatMessage message) {
    final list = messages.putIfAbsent(message.conversationId, () => []);
    final index = list.indexWhere((m) => m.id == message.id);
    if (index == -1) {
      list.add(message);
    } else {
      list[index] = message;
    }
  }

  void _updateConversation(String id, Conversation Function(Conversation) update) {
    for (var i = 0; i < conversations.length; i++) {
      if (conversations[i].id == id) {
        conversations[i] = update(conversations[i]);
        return;
      }
    }
    for (var i = 0; i < archivedConversations.length; i++) {
      if (archivedConversations[i].id == id) {
        archivedConversations[i] = update(archivedConversations[i]);
        return;
      }
    }
  }

  void _handleSocketEvent(Map<String, dynamic> event) {
    final type = asString(event['type']);
    switch (type) {
      case 'chat_message':
        final message = ChatMessage.fromJson(event['message']);
        _upsertMessage(message);
        _updateConversation(message.conversationId, (c) {
          final isMine = message.sender?.id == currentUserId;
          return c.copyWith(
            lastMessage: message,
            lastMessageAt: message.createdAt ?? DateTime.now(),
            unreadCount: isMine ? c.unreadCount : c.unreadCount + 1,
          );
        });
        notifyListeners();
        break;
      case 'message_edited':
        final message = ChatMessage.fromJson(event['message']);
        _upsertMessage(message);
        notifyListeners();
        break;
      case 'message_deleted':
        final conversationId = asString(event['conversation_id']);
        final messageId = asString(event['message_id']);
        for (final list in messages.values) {
          final index = list.indexWhere((m) => m.id == messageId);
          if (index != -1) {
            final current = list[index];
            list[index] = ChatMessage(
              id: current.id,
              conversationId: current.conversationId,
              sender: current.sender,
              messageType: current.messageType,
              content: '',
              createdAt: current.createdAt,
              isDeleted: true,
              isViewOnce: current.isViewOnce,
              isForwarded: current.isForwarded,
              isEdited: current.isEdited,
              deliveryStatus: current.deliveryStatus,
            );
            break;
          }
        }
        if (conversationId.isNotEmpty) {
          // conversation id is not always included; the loop above handles the visible thread
        }
        notifyListeners();
        break;
      case 'message_read':
        final readerId = asInt(event['reader_id']);
        if (readerId == currentUserId) break;
        final ids = asList(event['message_ids']).map((v) => v.toString()).toSet();
        for (final list in messages.values) {
          for (var i = 0; i < list.length; i++) {
            if (ids.contains(list[i].id)) {
              final m = list[i];
              list[i] = ChatMessage(
                id: m.id,
                conversationId: m.conversationId,
                sender: m.sender,
                messageType: m.messageType,
                content: m.content,
                file: m.file,
                fileName: m.fileName,
                fileSize: m.fileSize,
                createdAt: m.createdAt,
                isDeleted: m.isDeleted,
                isViewOnce: m.isViewOnce,
                isForwarded: m.isForwarded,
                isEdited: m.isEdited,
                deliveryStatus: 'read',
                reactions: m.reactions,
              );
            }
          }
        }
        notifyListeners();
        break;
      case 'typing':
        final conversationId = asString(event['conversation_id']);
        final userId = asInt(event['user_id']);
        final username = asString(event['username'], 'Someone');
        final isTyping = asBool(event['is_typing'], true);
        typing.putIfAbsent(conversationId, () => {});
        if (isTyping) {
          typing[conversationId]![userId] = username;
        } else {
          typing[conversationId]!.remove(userId);
        }
        notifyListeners();
        break;
      case 'presence':
        // Presence could be reflected in the open chat header; messages refresh handles it.
        break;
      default:
        break;
    }
  }
}
