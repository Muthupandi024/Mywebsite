import logging
import smtplib
from email.message import EmailMessage
from typing import Optional

from app.core.config import get_settings
from app.models.portfolio import WebsiteSetting

logger = logging.getLogger(__name__)


def send_contact_notification(
    *,
    recipient_email: str,
    sender_name: str,
    sender_email: str,
    subject: str,
    message_body: str,
    website_settings: Optional[WebsiteSetting],
) -> bool:
    """
    Send an email notification to the portfolio owner when a visitor submits the contact form.
    SMTP password is read strictly from environment variables.
    """
    settings = get_settings()
    if not website_settings or not website_settings.email_notifications_enabled:
        return False

    smtp_host = website_settings.smtp_host or settings.SMTP_HOST
    smtp_port = website_settings.smtp_port or settings.SMTP_PORT
    smtp_user = website_settings.smtp_user or settings.SMTP_USER
    smtp_from = website_settings.smtp_from or settings.SMTP_FROM or smtp_user
    smtp_password = settings.SMTP_PASSWORD.replace(" ", "").strip()

    if not smtp_host or not smtp_user or not smtp_password or not recipient_email:
        logger.warning("Email notifications enabled but SMTP credentials are incomplete.")
        return False

    msg = EmailMessage()
    msg["Subject"] = f"[Portfolio Contact] {subject}"
    msg["From"] = smtp_from
    msg["To"] = recipient_email
    msg["Reply-To"] = sender_email
    msg.set_content(
        f"New message from your portfolio website:\n\n"
        f"Name: {sender_name}\n"
        f"Email: {sender_email}\n"
        f"Subject: {subject}\n\n"
        f"Message:\n{message_body}\n"
    )

    try:
        with smtplib.SMTP(smtp_host, int(smtp_port), timeout=10) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            server.login(smtp_user, smtp_password)
            server.send_message(msg)
        return True
    except Exception as exc:
        logger.error("Failed to send contact notification email: %s", exc)
        return False


def send_password_reset_otp(
    *,
    recipient_email: str,
    otp_code: str,
    website_settings: Optional[WebsiteSetting],
) -> bool:
    """
    Send a 6-digit password reset code to the portfolio owner's email.
    Returns True if sent via SMTP, False if SMTP is not configured or failed.
    """
    settings = get_settings()
    smtp_host = (website_settings.smtp_host if website_settings else None) or settings.SMTP_HOST
    smtp_port = (website_settings.smtp_port if website_settings else None) or settings.SMTP_PORT
    smtp_user = (website_settings.smtp_user if website_settings else None) or settings.SMTP_USER
    smtp_from = (
        (website_settings.smtp_from if website_settings else None)
        or settings.SMTP_FROM
        or smtp_user
    )
    smtp_password = settings.SMTP_PASSWORD.replace(" ", "").strip()

    if not smtp_host or not smtp_user or not smtp_password or not recipient_email:
        return False

    msg = EmailMessage()
    msg["Subject"] = "[Portfolio Admin] Password Reset Verification Code"
    msg["From"] = smtp_from
    msg["To"] = recipient_email
    msg.set_content(
        f"Your portfolio admin password reset verification code is:\n\n"
        f"    {otp_code}\n\n"
        f"This code expires in 15 minutes. If you did not request a reset, you can ignore this email.\n"
    )

    try:
        with smtplib.SMTP(smtp_host, int(smtp_port), timeout=10) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            server.login(smtp_user, smtp_password)
            server.send_message(msg)
        return True
    except Exception as exc:
        logger.error("Failed to send password reset email: %s", exc)
        return False
