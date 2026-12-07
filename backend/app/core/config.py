from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file='.env', env_file_encoding='utf-8', case_sensitive=False, extra='ignore')

    app_name: str = 'Muthupandi Portfolio API'
    api_prefix: str = '/api'
    database_url: str = 'sqlite+aiosqlite:///./portfolio.db'
    jwt_secret: str = 'dev-jwt-secret'
    jwt_refresh_secret: str = 'dev-jwt-refresh-secret'
    access_token_expire_minutes: int = 60
    refresh_token_expire_days: int = 7
    admin_email: str = 'cmuthupandi302@gmail.com'
    admin_password: str = 'admin123'
    allowed_origins: str = 'http://localhost:3000,http://localhost:5173'
    upload_dir: str = 'uploads'
    smtp_host: str = ''
    smtp_port: int = 587
    smtp_username: str = ''
    smtp_password: str = ''

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(',') if origin.strip()]


settings = Settings()
