from contextlib import asynccontextmanager
from xml.sax.saxutils import escape

from fastapi import Depends, FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from app.api.v1 import api_router
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine, get_db
from app.models.portfolio import Project
from app.services.seed_service import run_all_seeds

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings.upload_path.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        run_all_seeds(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs" if settings.DEBUG else None,
    redoc_url="/api/redoc" if settings.DEBUG else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "X-CSRF-Token", "Accept"],
    expose_headers=["X-CSRF-Token"],
)

settings.upload_path.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(settings.upload_path)), name="uploads")

app.include_router(api_router)


@app.get("/health")
def health_check() -> dict:
    return {"status": "ok", "service": "portfolio-api"}


@app.get("/robots.txt", include_in_schema=False)
def robots_txt() -> Response:
    base = settings.FRONTEND_URL.rstrip("/")
    content = (
        "User-agent: *\n"
        "Allow: /\n"
        "Disallow: /admin/\n"
        "Disallow: /api/\n"
        f"Sitemap: {base}/sitemap.xml\n"
    )
    return Response(content=content, media_type="text/plain")


@app.get("/sitemap.xml", include_in_schema=False)
def sitemap_xml(db: Session = Depends(get_db)) -> Response:
    base = settings.FRONTEND_URL.rstrip("/")
    static_paths = [
        "/",
        "/about",
        "/skills",
        "/projects",
        "/experience",
        "/education",
        "/certificates",
        "/achievements",
        "/contact",
    ]
    projects = db.query(Project).filter(Project.is_published.is_(True)).all()
    urls = [f"{base}{path}" for path in static_paths] + [
        f"{base}/projects/{escape(p.slug)}" for p in projects
    ]
    url_nodes = "".join(f"<url><loc>{escape(u)}</loc></url>" for u in urls)
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        f"{url_nodes}</urlset>"
    )
    return Response(content=xml, media_type="application/xml")
