from rest_framework.permissions import BasePermission, SAFE_METHODS
from .models import User

class IsAdminRole(BasePermission):
    """Allow access only to Admin users (or Django superusers)."""
    message = 'Admin access is required for this action.'

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.role == User.Role.ADMIN or request.user.is_superuser)
        )


class IsCustomerRole(BasePermission):
    """Allow access only to Customer users (or Django superusers)."""
    message = 'Customer access is required for this action.'

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.CUSTOMER
        )


class IsAdminOrReadOnly(BasePermission):
    """
    Authenticated users can read (GET, HEAD, OPTIONS).
    Only Admins can create, update, or delete (POST, PUT, PATCH, DELETE).
    """
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.method in SAFE_METHODS:
            return True
        return request.user.role == User.Role.ADMIN or request.user.is_superuser


class IsOrderOwnerOrAdmin(BasePermission):
    """
    Object-level permission:
    Customers can only access their own orders; Admins can access any order.
    """
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        if request.user.role == User.Role.ADMIN or request.user.is_superuser:
            return True
        return obj.customer == request.user