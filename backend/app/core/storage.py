import uuid
from pathlib import Path
from typing import Optional, Set, Tuple

from fastapi import HTTPException, UploadFile, status

from app.core.config import get_settings

ALLOWED_IMAGE_EXTENSIONS: Set[str] = {".png", ".jpg", ".jpeg", ".webp"}
ALLOWED_PDF_EXTENSIONS: Set[str] = {".pdf"}
ALLOWED_UPLOAD_CATEGORIES: Set[str] = {
    "profile",
    "projects",
    "certificates",
    "achievements",
    "resumes",
    "seo",
}


def _verify_magic_bytes(content: bytes, ext: str) -> bool:
    if ext == ".png":
        return content.startswith(b"\x89PNG\r\n\x1a\n")
    if ext in {".jpg", ".jpeg"}:
        return content.startswith(b"\xff\xd8\xff")
    if ext == ".webp":
        return len(content) >= 12 and content[:4] == b"RIFF" and content[8:12] == b"WEBP"
    if ext == ".pdf":
        return content.lstrip()[:5] == b"%PDF-"
    return False


async def save_validated_upload(
    file: UploadFile,
    category: str,
    allow_pdf: bool = False,
    allow_image: bool = True,
) -> Tuple[str, str, int]:
    """
    Validate extension, magic bytes, category, and size before storing safely.
    Returns (public_relative_url, original_filename, size_bytes).
    """
    if category not in ALLOWED_UPLOAD_CATEGORIES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid upload category.",
        )

    original_name = Path(file.filename or "file").name
    ext = Path(original_name).suffix.lower()

    allowed_exts: Set[str] = set()
    if allow_image:
        allowed_exts |= ALLOWED_IMAGE_EXTENSIONS
    if allow_pdf:
        allowed_exts |= ALLOWED_PDF_EXTENSIONS

    if ext not in allowed_exts:
        allowed_str = ", ".join(sorted(allowed_exts))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{ext}'. Allowed: {allowed_str}",
        )

    settings = get_settings()
    max_mb = settings.MAX_PDF_SIZE_MB if ext == ".pdf" else settings.MAX_IMAGE_SIZE_MB
    max_bytes = max_mb * 1024 * 1024

    content = await file.read()
    size_bytes = len(content)
    if size_bytes == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if size_bytes > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum allowed size of {max_mb} MB.",
        )

    if not _verify_magic_bytes(content, ext):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match its declared file type.",
        )

    target_dir = settings.upload_path / category
    target_dir.mkdir(parents=True, exist_ok=True)
    safe_filename = f"{uuid.uuid4().hex}{ext}"
    target_path = (target_dir / safe_filename).resolve()

    # Prevent path traversal
    if settings.upload_path.resolve() not in target_path.parents:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file path.",
        )

    target_path.write_bytes(content)
    return f"/uploads/{category}/{safe_filename}", original_name, size_bytes


def delete_upload_if_local(file_url: Optional[str]) -> None:
    if not file_url or not file_url.startswith("/uploads/"):
        return
    settings = get_settings()
    rel = file_url.removeprefix("/uploads/")
    candidate = (settings.upload_path / rel).resolve()
    upload_root = settings.upload_path.resolve()
    if upload_root in candidate.parents and candidate.is_file():
        candidate.unlink(missing_ok=True)
