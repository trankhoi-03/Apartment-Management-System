from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str
    ENCRYPTION_KEY: str  # 32 bytes, base64 encoded (Fernet key)

    # JWT
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480  # 8 giờ
 

    GMAIL_SENDER: str = ""
    GMAIL_APP_PASSWORD: str = ""
    GMAIL_SENDER_NAME: str = "Quản lý phòng trọ"


    # CORS
    CORS_ORIGINS: str = (
        "http://localhost:5173,"
        "https://apartment-management-system-mu.vercel.app"
    )

    EMAIL_ENABLED: bool = True

    class Config:
        env_file = ".env",
        extra="ignore"


settings = Settings()