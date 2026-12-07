from rest_framework.pagination import PageNumberPagination, CursorPagination
from rest_framework.response import Response


class StandardResultsPagination(PageNumberPagination):
    """Default pagination for list endpoints."""

    page_size = 30
    page_size_query_param = "page_size"
    max_page_size = 100

    def get_paginated_response(self, data):
        return Response(
            {
                "count": self.page.paginator.count,
                "total_pages": self.page.paginator.num_pages,
                "current_page": self.page.number,
                "next": self.get_next_link(),
                "previous": self.get_previous_link(),
                "results": data,
            }
        )


class MessageCursorPagination(CursorPagination):
    """Cursor-based pagination for infinite-scrolling message history."""

    page_size = 30
    max_page_size = 100
    ordering = "-created_at"
    cursor_query_param = "cursor"
