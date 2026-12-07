from collections.abc import AsyncGenerator
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings


def prepare_database_config(database_url: str) -> tuple[str, dict]:
    """Normalize PostgreSQL URLs for asyncpg and map SSL query params."""
    url = database_url.strip()
    if url.startswith('postgres://'):
        url = 'postgresql+asyncpg://' + url[len('postgres://'):]
    elif url.startswith('postgresql://'):
        url = 'postgresql+asyncpg://' + url[len('postgresql://'):]

    connect_args: dict = {}
    if url.startswith('postgresql+asyncpg://'):
        parsed = urlsplit(url)
        query_params = parse_qsl(parsed.query, keep_blank_values=True)
        filtered_params = []
        for key, value in query_params:
            lower_key = key.lower()
            if lower_key == 'sslmode':
                if value:
                    connect_args['ssl'] = value
            elif lower_key == 'channel_binding':
                # asyncpg does not accept libpq's channel_binding query parameter.
                continue
            else:
                filtered_params.append((key, value))
        url = urlunsplit(parsed._replace(query=urlencode(filtered_params)))

    return url, connect_args


db_url, db_connect_args = prepare_database_config(settings.database_url)
engine = create_async_engine(
    db_url,
    echo=False,
    future=True,
    pool_pre_ping=not db_url.startswith('sqlite'),
    connect_args=db_connect_args,
)
AsyncSessionLocal = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        yield session
