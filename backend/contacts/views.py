from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from contacts.models import BlockedUser, Contact
from contacts.serializers import BlockedUserSerializer, ContactSerializer
from contacts.services import BlockService, ContactService


class ContactListCreateView(generics.ListCreateAPIView):
    serializer_class = ContactSerializer

    def get_queryset(self):
        qs = Contact.objects.filter(user=self.request.user).select_related("contact_user")
        search = self.request.query_params.get("q")
        favorites_only = self.request.query_params.get("favorites")
        if search:
            qs = qs.filter(contact_user__username__icontains=search)
        if favorites_only == "true":
            qs = qs.filter(is_favorite=True)
        return qs.order_by("contact_user__username")

    def create(self, request, *args, **kwargs):
        contact = ContactService.add_contact(
            request.user,
            request.data.get("contact_user_id"),
            request.data.get("nickname", ""),
        )
        return Response(ContactSerializer(contact).data, status=status.HTTP_201_CREATED)


class ContactDetailView(generics.DestroyAPIView):
    serializer_class = ContactSerializer
    queryset = Contact.objects.all()

    def get_queryset(self):
        return Contact.objects.filter(user=self.request.user)


class ToggleFavoriteView(APIView):
    def post(self, request, pk):
        contact = ContactService.toggle_favorite(request.user, pk)
        return Response(ContactSerializer(contact).data)


class BlockedUserListView(generics.ListAPIView):
    serializer_class = BlockedUserSerializer

    def get_queryset(self):
        return BlockedUser.objects.filter(user=self.request.user).select_related("blocked_user")


class BlockUserView(APIView):
    def post(self, request):
        blocked = BlockService.block_user(request.user, request.data.get("user_id"))
        return Response(BlockedUserSerializer(blocked).data, status=status.HTTP_201_CREATED)


class UnblockUserView(APIView):
    def post(self, request, user_id):
        BlockService.unblock_user(request.user, user_id)
        return Response({"success": True, "message": "User unblocked."})
