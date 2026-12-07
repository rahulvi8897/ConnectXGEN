from django.core.exceptions import ValidationError

ALLOWED_MEDIA_EXTENSIONS = {
    "image": [".jpg", ".jpeg", ".png", ".gif", ".webp"],
    "video": [".mp4", ".mov", ".webm", ".mkv"],
    "audio": [".mp3", ".wav", ".ogg", ".m4a"],
    "document": [".pdf", ".doc", ".docx", ".xls", ".xlsx", ".zip", ".txt"],
}

MAX_FILE_SIZE_MB = 25


def validate_file_size(file):
    limit_bytes = MAX_FILE_SIZE_MB * 1024 * 1024
    if file.size > limit_bytes:
        raise ValidationError(f"File size must not exceed {MAX_FILE_SIZE_MB}MB.")


def get_media_type(filename: str) -> str:
    ext = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    for media_type, extensions in ALLOWED_MEDIA_EXTENSIONS.items():
        if ext in extensions:
            return media_type
    return "document"
