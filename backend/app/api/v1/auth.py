import hashlib
import logging
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import desc, or_
from sqlalchemy.orm import Session

from app.api.deps import ALLOWED_ADMIN_ROLES, get_optional_admin, require_admin
from app.core.config import get_settings
from app.core.database import get_db
from app.core.rate_limit import (
    forgot_password_rate_limiter,
    get_client_ip,
    login_rate_limiter,
    reset_password_rate_limiter,
)
from app.core.security import (
    ACCESS_COOKIE_NAME,
    CSRF_COOKIE_NAME,
    REFRESH_COOKIE_NAME,
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_csrf_token,
    hash_password,
    verify_password,
)
from app.models.portfolio import AdminUser, PasswordResetToken, WebsiteSetting
from app.schemas.portfolio import (
    AdminUserOut,
    AuthStatusResponse,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    ResetPasswordRequest,
)
from app.services.email_service import send_password_reset_otp

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _set_auth_cookies(response: Response, user: AdminUser) -> None:
    settings = get_settings()
    access_token = create_access_token(user.id, user.role)
    refresh_token = create_refresh_token(user.id, user.role)
    csrf_token = generate_csrf_token()
    response.headers["X-CSRF-Token"] = csrf_token

    cookie_kwargs = {
        "httponly": True,
        "secure": settings.COOKIE_SECURE,
        "samesite": settings.COOKIE_SAMESITE,
        "path": "/",
    }

    response.set_cookie(
        key=ACCESS_COOKIE_NAME,
        value=access_token,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        **cookie_kwargs,
    )
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 3600,
        **cookie_kwargs,
    )
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=csrf_token,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 3600,
        httponly=False,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        path="/",
    )


def _clear_auth_cookies(response: Response) -> None:
    for name in (ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME, CSRF_COOKIE_NAME):
        response.delete_cookie(key=name, path="/")


@router.post("/login", response_model=AuthStatusResponse)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthStatusResponse:
    client_ip = get_client_ip(request)
    login_rate_limiter.check(f"login:{client_ip}")

    identifier = payload.identifier.strip()
    user = (
        db.query(AdminUser)
        .filter(
            or_(
                AdminUser.email == identifier.lower(),
                AdminUser.username == identifier,
            )
        )
        .first()
    )

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials.",
        )

    if not user.is_active or user.role not in ALLOWED_ADMIN_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is disabled or lacks owner permissions.",
        )

    user.last_login_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(user)

    _set_auth_cookies(response, user)
    return AuthStatusResponse(authenticated=True, user=AdminUserOut.model_validate(user))


@router.post("/refresh", response_model=AuthStatusResponse)
def refresh_session(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthStatusResponse:
    refresh_token = request.cookies.get(REFRESH_COOKIE_NAME)
    if not refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token missing.",
        )
    decoded = decode_token(refresh_token, expected_type="refresh")
    if not decoded or not str(decoded.get("sub", "")).isdigit():
        _clear_auth_cookies(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please sign in again.",
        )

    user = db.query(AdminUser).filter(AdminUser.id == int(decoded["sub"])).first()
    if not user or not user.is_active or user.role not in ALLOWED_ADMIN_ROLES:
        _clear_auth_cookies(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account unauthorized.",
        )

    _set_auth_cookies(response, user)
    return AuthStatusResponse(authenticated=True, user=AdminUserOut.model_validate(user))


@router.post("/logout")
def logout(response: Response) -> dict:
    _clear_auth_cookies(response)
    return {"message": "Logged out successfully."}


@router.get("/status", response_model=AuthStatusResponse)
def auth_status(
    request: Request,
    response: Response,
    admin: AdminUser | None = Depends(get_optional_admin),
) -> AuthStatusResponse:
    if not admin:
        return AuthStatusResponse(authenticated=False, user=None)
    csrf_token = request.cookies.get(CSRF_COOKIE_NAME)
    if csrf_token:
        response.headers["X-CSRF-Token"] = csrf_token
    return AuthStatusResponse(authenticated=True, user=AdminUserOut.model_validate(admin))


@router.get("/me", response_model=AdminUserOut)
def get_me(admin: AdminUser = Depends(require_admin)) -> AdminUserOut:
    return AdminUserOut.model_validate(admin)


def _hash_otp(otp: str) -> str:
    secret = get_settings().JWT_SECRET_KEY
    return hashlib.sha256(f"{otp}:{secret}".encode("utf-8")).hexdigest()


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    response: Response,
    admin: AdminUser = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    if not verify_password(payload.current_password, admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    if payload.new_password != payload.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password and confirmation do not match.",
        )

    if payload.new_password == payload.current_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from your current password.",
        )

    admin.password_hash = hash_password(payload.new_password)
    db.commit()
    db.refresh(admin)
    _set_auth_cookies(response, admin)
    return {"message": "Admin password updated successfully."}


@router.post("/forgot-password")
def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> dict:
    client_ip = get_client_ip(request)
    forgot_password_rate_limiter.check(f"forgot:{client_ip}")

    email_norm = str(payload.email).strip().lower()
    user = db.query(AdminUser).filter(AdminUser.email == email_norm).first()

    generic_message = (
        "If an active owner account matches that email, a 6-digit verification code has been issued. "
        "Check your inbox (or the backend server console in local development when SMTP is not configured)."
    )

    if not user or not user.is_active or user.role not in ALLOWED_ADMIN_ROLES:
        return {"message": generic_message}

    now = datetime.now(timezone.utc)
    db.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user.id,
        PasswordResetToken.used_at.is_(None),
    ).update({PasswordResetToken.used_at: now})

    otp_code = f"{secrets.randbelow(1_000_000):06d}"
    token_row = PasswordResetToken(
        user_id=user.id,
        otp_hash=_hash_otp(otp_code),
        expires_at=now + timedelta(minutes=15),
        attempts=0,
    )
    db.add(token_row)
    db.commit()

    website_settings = db.query(WebsiteSetting).first()
    sent = send_password_reset_otp(
        recipient_email=user.email,
        otp_code=otp_code,
        website_settings=website_settings,
    )
    settings = get_settings()
    if not sent and settings.ENVIRONMENT != "production":
        logger.warning(
            "[DEV ONLY] Password reset OTP for %s: %s (expires in 15 minutes)",
            user.email,
            otp_code,
        )
        print(f"\n[DEV ONLY] Admin Password Reset OTP for {user.email}: {otp_code}\n", flush=True)

    return {"message": generic_message}


@router.post("/reset-password")
def reset_password(
    payload: ResetPasswordRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> dict:
    client_ip = get_client_ip(request)
    reset_password_rate_limiter.check(f"reset:{client_ip}")

    if payload.new_password != payload.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password and confirmation do not match.",
        )

    email_norm = str(payload.email).strip().lower()
    user = db.query(AdminUser).filter(AdminUser.email == email_norm).first()
    if not user or not user.is_active or user.role not in ALLOWED_ADMIN_ROLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification code.",
        )

    token_row = (
        db.query(PasswordResetToken)
        .filter(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.used_at.is_(None),
        )
        .order_by(desc(PasswordResetToken.created_at), desc(PasswordResetToken.id))
        .first()
    )
    now = datetime.now(timezone.utc)
    if not token_row or _as_utc(token_row.expires_at) < now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification code. Please request a new one.",
        )

    if token_row.attempts >= 5:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many invalid code attempts. Please request a new reset code.",
        )

    if not secrets.compare_digest(_hash_otp(payload.otp_code), token_row.otp_hash):
        token_row.attempts += 1
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid verification code.",
        )

    token_row.used_at = now
    user.password_hash = hash_password(payload.new_password)
    db.commit()
    _clear_auth_cookies(response)
    return {"message": "Password reset successfully. You can now sign in with your new password."}
