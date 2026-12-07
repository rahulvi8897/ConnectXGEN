import '../core/app_config.dart';

Map<String, dynamic> asMap(dynamic value) {
  if (value is Map<String, dynamic>) return value;
  if (value is Map) return value.map((key, val) => MapEntry(key.toString(), val));
  return <String, dynamic>{};
}

List<dynamic> asList(dynamic value) => value is List ? value : const [];

String asString(dynamic value, [String fallback = '']) {
  if (value == null) return fallback;
  return value.toString();
}

int asInt(dynamic value, [int fallback = 0]) {
  if (value is int) return value;
  return int.tryParse(value?.toString() ?? '') ?? fallback;
}

bool asBool(dynamic value, [bool fallback = false]) {
  if (value is bool) return value;
  if (value is num) return value != 0;
  final text = value?.toString().toLowerCase();
  if (text == 'true' || text == '1') return true;
  if (text == 'false' || text == '0') return false;
  return fallback;
}

DateTime? asDate(dynamic value) {
  if (value == null) return null;
  return DateTime.tryParse(value.toString())?.toLocal();
}

class AppUser {
  const AppUser({
    required this.id,
    required this.username,
    this.firstName = '',
    this.lastName = '',
    this.email = '',
    this.phoneNumber = '',
    this.avatar,
    this.about = '',
    this.role = 'member',
    this.isOnline = false,
    this.lastSeen,
    this.isStaff = false,
    this.isSuperuser = false,
    this.isSuspended = false,
    this.lastLoginIp = '',
    this.lastActiveAt,
    this.dateJoined,
  });

  final int id;
  final String username;
  final String firstName;
  final String lastName;
  final String email;
  final String phoneNumber;
  final String? avatar;
  final String about;
  final String role;
  final bool isOnline;
  final DateTime? lastSeen;
  final bool isStaff;
  final bool isSuperuser;
  final bool isSuspended;
  final String lastLoginIp;
  final DateTime? lastActiveAt;
  final DateTime? dateJoined;

  String get displayName {
    final full = '$firstName $lastName'.trim();
    return full.isEmpty ? username : full;
  }

  String get roleLabel {
    switch (role) {
      case 'owner':
        return 'Owner';
      case 'admin':
        return 'Admin';
      case 'moderator':
        return 'Moderator';
      default:
        return 'Member';
    }
  }

  bool get isAdmin => isSuperuser || isStaff || role == 'owner' || role == 'admin';

  factory AppUser.fromJson(dynamic raw) {
    final json = asMap(raw);
    return AppUser(
      id: asInt(json['id']),
      username: asString(json['username'], 'Unknown'),
      firstName: asString(json['first_name']),
      lastName: asString(json['last_name']),
      email: asString(json['email']),
      phoneNumber: asString(json['phone_number']),
      avatar: AppConfig.fixMediaUrl(asString(json['avatar'])),
      about: asString(json['about']),
      role: asString(json['role'], 'member'),
      isOnline: asBool(json['is_online']),
      lastSeen: asDate(json['last_seen']),
      isStaff: asBool(json['is_staff']),
      isSuperuser: asBool(json['is_superuser']),
      isSuspended: asBool(json['is_suspended']),
      lastLoginIp: asString(json['last_login_ip']),
      lastActiveAt: asDate(json['last_active_at']),
      dateJoined: asDate(json['date_joined']),
    );
  }
}

class ChatMessage {
  const ChatMessage({
    required this.id,
    required this.conversationId,
    this.sender,
    this.messageType = 'text',
    this.content = '',
    this.file,
    this.fileName = '',
    this.fileSize = 0,
    this.createdAt,
    this.isDeleted = false,
    this.isViewOnce = false,
    this.isForwarded = false,
    this.isEdited = false,
    this.deliveryStatus = 'sent',
    this.reactions = const [],
  });

  final String id;
  final String conversationId;
  final AppUser? sender;
  final String messageType;
  final String content;
  final String? file;
  final String fileName;
  final int fileSize;
  final DateTime? createdAt;
  final bool isDeleted;
  final bool isViewOnce;
  final bool isForwarded;
  final bool isEdited;
  final String deliveryStatus;
  final List<dynamic> reactions;

  String get preview {
    if (isDeleted) return 'This message was deleted';
    if (content.trim().isNotEmpty) return content;
    switch (messageType) {
      case 'image':
        return 'Photo';
      case 'video':
        return 'Video';
      case 'audio':
        return 'Audio';
      case 'voice':
        return 'Voice message';
      case 'document':
        return fileName.isEmpty ? 'Document' : fileName;
      default:
        return 'Message';
    }
  }

  factory ChatMessage.fromJson(dynamic raw) {
    final json = asMap(raw);
    return ChatMessage(
      id: asString(json['id']),
      conversationId: asString(json['conversation_id'] ?? json['conversation']),
      sender: json['sender'] == null ? null : AppUser.fromJson(json['sender']),
      messageType: asString(json['message_type'], 'text'),
      content: asString(json['content']),
      file: AppConfig.fixMediaUrl(asString(json['file'])),
      fileName: asString(json['file_name']),
      fileSize: asInt(json['file_size']),
      createdAt: asDate(json['created_at']),
      isDeleted: asBool(json['is_deleted_for_everyone']),
      isViewOnce: asBool(json['is_view_once']),
      isForwarded: asBool(json['is_forwarded']),
      isEdited: asBool(json['is_edited']),
      deliveryStatus: asString(json['delivery_status'], 'sent'),
      reactions: asList(json['reactions']),
    );
  }
}

class Conversation {
  const Conversation({
    required this.id,
    required this.conversationType,
    this.otherParticipant,
    this.groupId,
    this.groupName = '',
    this.groupAvatar,
    this.groupMemberCount = 0,
    this.lastMessage,
    this.lastMessageAt,
    this.unreadCount = 0,
    this.isMuted = false,
    this.isPinned = false,
    this.isArchived = false,
    this.isFavorite = false,
    this.disappearingSeconds = 0,
    this.createdAt,
  });

  final String id;
  final String conversationType;
  final AppUser? otherParticipant;
  final String? groupId;
  final String groupName;
  final String? groupAvatar;
  final int groupMemberCount;
  final ChatMessage? lastMessage;
  final DateTime? lastMessageAt;
  final int unreadCount;
  final bool isMuted;
  final bool isPinned;
  final bool isArchived;
  final bool isFavorite;
  final int disappearingSeconds;
  final DateTime? createdAt;

  bool get isGroup => conversationType == 'group';
  String get title => isGroup ? (groupName.isEmpty ? 'Group' : groupName) : (otherParticipant?.displayName ?? 'Chat');
  String? get avatar => isGroup ? groupAvatar : otherParticipant?.avatar;

  factory Conversation.fromJson(dynamic raw) {
    final json = asMap(raw);
    final group = asMap(json['group']);
    final last = json['last_message'];
    return Conversation(
      id: asString(json['id']),
      conversationType: asString(json['conversation_type'], 'direct'),
      otherParticipant: json['other_participant'] == null
          ? null
          : AppUser.fromJson(json['other_participant']),
      groupId: group['id'] == null ? null : asString(group['id']),
      groupName: asString(group['name']),
      groupAvatar: AppConfig.fixMediaUrl(asString(group['avatar'])),
      groupMemberCount: asInt(group['member_count']),
      lastMessage: last == null ? null : ChatMessage.fromJson(last),
      lastMessageAt: asDate(json['last_message_at']),
      unreadCount: asInt(json['unread_count']),
      isMuted: asBool(json['is_muted']),
      isPinned: asBool(json['is_pinned']),
      isArchived: asBool(json['is_archived']),
      isFavorite: asBool(json['is_favorite']),
      disappearingSeconds: asInt(json['disappearing_seconds']),
      createdAt: asDate(json['created_at']),
    );
  }

  Conversation copyWith({
    ChatMessage? lastMessage,
    DateTime? lastMessageAt,
    int? unreadCount,
    bool? isMuted,
    bool? isPinned,
    bool? isArchived,
    bool? isFavorite,
    int? disappearingSeconds,
  }) {
    return Conversation(
      id: id,
      conversationType: conversationType,
      otherParticipant: otherParticipant,
      groupId: groupId,
      groupName: groupName,
      groupAvatar: groupAvatar,
      groupMemberCount: groupMemberCount,
      lastMessage: lastMessage ?? this.lastMessage,
      lastMessageAt: lastMessageAt ?? this.lastMessageAt,
      unreadCount: unreadCount ?? this.unreadCount,
      isMuted: isMuted ?? this.isMuted,
      isPinned: isPinned ?? this.isPinned,
      isArchived: isArchived ?? this.isArchived,
      isFavorite: isFavorite ?? this.isFavorite,
      disappearingSeconds: disappearingSeconds ?? this.disappearingSeconds,
      createdAt: createdAt,
    );
  }
}

class Contact {
  const Contact({
    required this.id,
    required this.user,
    this.nickname = '',
    this.isFavorite = false,
  });

  final String id;
  final AppUser user;
  final String nickname;
  final bool isFavorite;

  String get title => nickname.trim().isEmpty ? user.displayName : nickname;

  factory Contact.fromJson(dynamic raw) {
    final json = asMap(raw);
    return Contact(
      id: asString(json['id']),
      user: AppUser.fromJson(json['contact_user']),
      nickname: asString(json['nickname']),
      isFavorite: asBool(json['is_favorite']),
    );
  }
}

class StatusItem {
  const StatusItem({
    required this.id,
    required this.user,
    this.statusType = 'text',
    this.text = '',
    this.image,
    this.backgroundColor = '#0E7C5A',
    this.createdAt,
    this.viewCount = 0,
    this.viewedByMe = false,
  });

  final String id;
  final AppUser user;
  final String statusType;
  final String text;
  final String? image;
  final String backgroundColor;
  final DateTime? createdAt;
  final int viewCount;
  final bool viewedByMe;

  factory StatusItem.fromJson(dynamic raw) {
    final json = asMap(raw);
    return StatusItem(
      id: asString(json['id']),
      user: AppUser.fromJson(json['user']),
      statusType: asString(json['status_type'], 'text'),
      text: asString(json['text']),
      image: AppConfig.fixMediaUrl(asString(json['image'])),
      backgroundColor: asString(json['background_color'], '#0E7C5A'),
      createdAt: asDate(json['created_at']),
      viewCount: asInt(json['view_count']),
      viewedByMe: asBool(json['viewed_by_me']),
    );
  }
}

class CallLogItem {
  const CallLogItem({
    required this.id,
    this.otherParty,
    this.callType = 'audio',
    this.status = 'missed',
    this.direction = 'incoming',
    this.durationSeconds = 0,
    this.createdAt,
    this.groupName = '',
  });

  final String id;
  final AppUser? otherParty;
  final String callType;
  final String status;
  final String direction;
  final int durationSeconds;
  final DateTime? createdAt;
  final String groupName;

  factory CallLogItem.fromJson(dynamic raw) {
    final json = asMap(raw);
    return CallLogItem(
      id: asString(json['id']),
      otherParty: json['other_party'] == null ? null : AppUser.fromJson(json['other_party']),
      callType: asString(json['call_type'], 'audio'),
      status: asString(json['status'], 'missed'),
      direction: asString(json['direction'], 'incoming'),
      durationSeconds: asInt(json['duration_seconds']),
      createdAt: asDate(json['created_at']),
      groupName: asString(json['group_name']),
    );
  }
}

class LoginActivity {
  const LoginActivity({
    required this.id,
    this.action = 'login',
    this.success = true,
    this.ipAddress = '',
    this.createdAt,
  });

  final int id;
  final String action;
  final bool success;
  final String ipAddress;
  final DateTime? createdAt;

  factory LoginActivity.fromJson(dynamic raw) {
    final json = asMap(raw);
    return LoginActivity(
      id: asInt(json['id']),
      action: asString(json['action'], 'login'),
      success: asBool(json['success'], true),
      ipAddress: asString(json['ip_address']),
      createdAt: asDate(json['created_at']),
    );
  }
}

class AdminUser {
  const AdminUser({
    required this.id,
    required this.username,
    this.email = '',
    this.role = 'member',
    this.isSuspended = false,
    this.isOnline = false,
    this.lastLoginIp = '',
    this.avatar,
  });

  final int id;
  final String username;
  final String email;
  final String role;
  final bool isSuspended;
  final bool isOnline;
  final String lastLoginIp;
  final String? avatar;

  factory AdminUser.fromJson(dynamic raw) {
    final json = asMap(raw);
    return AdminUser(
      id: asInt(json['id']),
      username: asString(json['username']),
      email: asString(json['email']),
      role: asString(json['role'], 'member'),
      isSuspended: asBool(json['is_suspended']),
      isOnline: asBool(json['is_online']),
      lastLoginIp: asString(json['last_login_ip']),
      avatar: AppConfig.fixMediaUrl(asString(json['avatar'])),
    );
  }
}
