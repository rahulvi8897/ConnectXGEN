from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsOwner(BasePermission):
    """Object-level permission: only the owner (obj.user / obj.created_by) may act."""

    owner_field = "user"

    def has_object_permission(self, request, view, obj):
        owner = getattr(obj, self.owner_field, None)
        return owner == request.user


class IsParticipant(BasePermission):
    """Object-level permission: the requesting user must be a participant of the conversation/group."""

    def has_object_permission(self, request, view, obj):
        get_participants = getattr(obj, "participants", None) or getattr(obj, "members", None)
        if get_participants is None:
            return False
        return get_participants.filter(pk=request.user.pk).exists()


class ReadOnlyOrIsAdmin(BasePermission):
    """Allows read access to anyone authenticated, write access only to admins of the resource."""

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        is_admin_check = getattr(obj, "is_admin", None)
        if callable(is_admin_check):
            return is_admin_check(request.user)
        return False


class IsAdminRole(BasePermission):
    """Allows access only to platform owners/admins (or Django staff/superusers)."""

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (user.is_superuser or user.is_staff or user.role in ("owner", "admin"))
        )


class IsModeratorOrAdminRole(BasePermission):
    """Allows access to moderators as well as owners/admins."""

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (
                user.is_superuser
                or user.is_staff
                or user.role in ("owner", "admin", "moderator")
            )
        )
