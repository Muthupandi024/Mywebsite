"""Emergency local CLI tool to reset the portfolio owner password directly on the server."""
import getpass
import sys

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.portfolio import AdminUser
from app.schemas.portfolio import _validate_strong_password


def main() -> None:
    db = SessionLocal()
    try:
        admin = db.query(AdminUser).first()
        if not admin:
            print("No admin user found in database. Run python run_seed.py first.")
            sys.exit(1)

        print(f"Resetting password for owner: {admin.email} ({admin.username})")
        new_pw = getpass.getpass("Enter new password: ")
        confirm_pw = getpass.getpass("Confirm new password: ")

        if new_pw != confirm_pw:
            print("Error: Passwords do not match.")
            sys.exit(1)

        try:
            _validate_strong_password(new_pw)
        except ValueError as exc:
            print(f"Error: {exc}")
            sys.exit(1)

        admin.password_hash = hash_password(new_pw)
        db.commit()
        print("Owner password updated successfully in database.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
