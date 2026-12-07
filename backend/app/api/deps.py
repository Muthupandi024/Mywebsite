import secrets
from typing import Optional

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import ACCESS_COOKIE_NAME, CSRF_COOKIE_NAME, decode_token
from app.models.portfolio import AdminUser

ALLOWED_ADMIN_ROLES = {"owner", "admin"}
MUTATING_METHODS = {"POST", "PUT", "PATCH", "DELETE"}


def _resolve_admin_from_request(request: Request, db: Session) -> Optional[AdminUser]:
    token = request.cookies.get(ACCESS_COOKIE_NAME)
    if not token:
        return None
    payload = decode_token(token, expected_type="access")
    if not payload:
        return None
    sub = payload.get("sub")
    if not sub or not str(sub).isdigit():
        return None
    user = db.query(AdminUser).filter(AdminUser.id == int(sub)).first()
    if not user or not user.is_active or user.role not in ALLOWED_ADMIN_ROLES:
        return None
    return user


def get_optional_admin(
    request: Request,
    db: Session = Depends(get_db),
) -> Optional[AdminUser]:
    return _resolve_admin_from_request(request, db)


def require_admin(
    request: Request,
    db: Session = Depends(get_db),
) -> AdminUser:
    user = _resolve_admin_from_request(request, db)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in as the portfolio owner.",
        )

    if request.method.upper() in MUTATING_METHODS:
        csrf_cookie = request.cookies.get(CSRF_COOKIE_NAME)
        csrf_header = request.headers.get("X-CSRF-Token")
        if (
            not csrf_cookie
            or not csrf_header
            or not secrets.compare_digest(csrf_cookie, csrf_header)
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Invalid or missing CSRF token.",
            )

    return user
