from pydantic_settings import BaseSettings
from typing import Optional
from dotenv import load_dotenv

load_dotenv()


class Settings(BaseSettings):
    # Supabase
    supabase_url: str = "https://your-project-id.supabase.co"
    supabase_key: str = "your-anon-key-here"
    supabase_service_key: Optional[str] = None
    supabase_table: str = "sensor_readings"
    supabase_db_url: Optional[str] = None

    # JWT
    jwt_secret: str = "change-this-to-a-random-secret-key-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expiration_minutes: int = 1440

    # Database
    database_url: str = "sqlite:///./users.db"

    class Config:
        env_file = ".env"


settings = Settings()
