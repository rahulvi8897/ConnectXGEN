import logging

from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status

logger = logging.getLogger("connectxgen")


class ServiceException(Exception):
    """Raised by service-layer classes for business-rule violations."""

    def __init__(self, message, code="error", http_status=status.HTTP_400_BAD_REQUEST):
        self.message = message
        self.code = code
        self.http_status = http_status
        super().__init__(message)


def custom_exception_handler(exc, context):
    """Wraps DRF's default handler to produce a consistent error envelope
    and to translate ServiceException into a proper HTTP response.
    """
    if isinstance(exc, ServiceException):
        logger.warning("ServiceException: %s (%s)", exc.message, exc.code)
        return Response(
            {"success": False, "code": exc.code, "message": exc.message},
            status=exc.http_status,
        )

    response = exception_handler(exc, context)

    if response is not None:
        logger.error("API error: %s | context=%s", exc, context.get("view"))
        response.data = {
            "success": False,
            "code": getattr(exc, "default_code", "error"),
            "message": response.data,
        }
        return response

    logger.exception("Unhandled exception in %s", context.get("view"))
    return None
