"""CLI script to initialize tables and seed initial portfolio + admin owner data."""
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.services.seed_service import run_all_seeds


def main() -> None:
    settings = get_settings()
    settings.upload_path.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        run_all_seeds(db)
        print("Database schema verified and seed completed.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
