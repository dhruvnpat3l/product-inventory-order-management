from django.shortcuts import render
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView
# Create your views here.
from rest_framework.exceptions import ValidationError
from .models import User
from .permissions import IsAdminRole
from .serializers import (
    CustomTokenObtainPairSerializer,
    RegisterSerializer,
    UserSerializer,
    UserRoleUpdateSerializer,
)


class CustomTokenObtainPairView(TokenObtainPairView):
    permission_classes = [permissions.AllowAny]
    serializer_class = CustomTokenObtainPairSerializer

class RegisterView(generics.CreateAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = RegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        refresh = CustomTokenObtainPairSerializer.get_token(user)

        return Response(
            {
                'user': UserSerializer(user).data,
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            },
            status=status.HTTP_201_CREATED,
        )

class MeView(APIView):
    """Returns the currently authenticated user (used by React on page refresh)."""
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserSerializer

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)



class UserListView(generics.ListAPIView):
    """Admin-only: list all users to manage roles in the frontend."""
    queryset = User.objects.all().order_by('-date_joined')
    serializer_class = UserSerializer
    permission_classes = [IsAdminRole]


class UserRoleUpdateView(generics.UpdateAPIView):
    """Admin-only: promote/demote a user's role."""
    queryset = User.objects.all()
    serializer_class = UserRoleUpdateSerializer
    permission_classes = [IsAdminRole]
    http_method_names = ['patch']

    def perform_update(self, serializer):
        target_user = self.get_object()
        new_role = serializer.validated_data.get('role')

        if target_user == self.request.user and new_role != User.Role.ADMIN:
            raise ValidationError({'role': 'You cannot demote your own account.'})
        if target_user.is_superuser and new_role != User.Role.ADMIN:
            raise ValidationError({'role': 'Cannot demote a superuser.'})

        serializer.save()