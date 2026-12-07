from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from groups.models import Group
from groups.serializers import CreateGroupSerializer, GroupDetailSerializer, GroupSummarySerializer
from groups.services import GroupService


class GroupListCreateView(generics.ListAPIView):
    serializer_class = GroupSummarySerializer

    def get_queryset(self):
        return GroupService.list_for_user(self.request.user)

    def post(self, request, *args, **kwargs):
        serializer = CreateGroupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        group = GroupService.create_group(
            request.user,
            serializer.validated_data["name"],
            serializer.validated_data.get("description", ""),
            serializer.validated_data["member_ids"],
        )
        return Response(GroupDetailSerializer(group, context={"request": request}).data, status=status.HTTP_201_CREATED)


class GroupDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = GroupDetailSerializer
    queryset = Group.objects.all()

    def perform_update(self, serializer):
        GroupService.update_group(
            self.request.user,
            self.get_object(),
            name=self.request.data.get("name"),
            description=self.request.data.get("description"),
        )

    def perform_destroy(self, instance):
        GroupService.delete_group(self.request.user, instance)


class GroupAvatarUploadView(APIView):
    def post(self, request, pk):
        group = generics.get_object_or_404(Group, pk=pk)
        group = GroupService.update_avatar(request.user, group, request.data.get("avatar"))
        return Response(GroupDetailSerializer(group, context={"request": request}).data)


class GroupAddMembersView(APIView):
    def post(self, request, pk):
        group = generics.get_object_or_404(Group, pk=pk)
        group = GroupService.add_members(request.user, group, request.data.get("member_ids", []))
        return Response(GroupDetailSerializer(group, context={"request": request}).data)


class GroupRemoveMemberView(APIView):
    def post(self, request, pk, user_id):
        group = generics.get_object_or_404(Group, pk=pk)
        GroupService.remove_member(request.user, group, user_id)
        return Response({"success": True})


class GroupSetAdminView(APIView):
    def post(self, request, pk, user_id):
        group = generics.get_object_or_404(Group, pk=pk)
        GroupService.set_admin(request.user, group, user_id, request.data.get("is_admin", True))
        return Response({"success": True})


class GroupLeaveView(APIView):
    def post(self, request, pk):
        group = generics.get_object_or_404(Group, pk=pk)
        GroupService.leave_group(request.user, group)
        return Response({"success": True})
