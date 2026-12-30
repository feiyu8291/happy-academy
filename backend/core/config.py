import os
import secrets
from pathlib import Path


def get_data_dir() -> Path:
    default_dir = Path(__file__).resolve().parent.parent.parent / "data"
    return Path(os.environ.get("DATA_DIR", str(default_dir)))


def get_db_path() -> Path:
    return get_data_dir() / "study.db"


def get_media_dir() -> Path:
    return get_data_dir() / "media"


def get_static_dir() -> Path:
    """内置随包静态资源目录（如 51 个标准拼音音频）"""
    return Path(__file__).resolve().parent.parent / "static"


def get_mount_dir() -> Path:
    """独立静态资源挂载卷目录（如古诗朗读 poem_audio）"""
    default_dir = Path(__file__).resolve().parent.parent.parent / "mount"
    return Path(os.environ.get("MOUNT_DIR", str(default_dir)))


def get_jwt_secret() -> str:
    env_secret = os.environ.get("JWT_SECRET")
    if env_secret:
        return env_secret

    secret_file = get_data_dir() / ".jwt_secret"
    get_data_dir().mkdir(parents=True, exist_ok=True)
    if secret_file.exists():
        stored = secret_file.read_text(encoding="utf-8").strip()
        if stored:
            return stored
    generated = secrets.token_urlsafe(32)
    secret_file.write_text(generated, encoding="utf-8")
    return generated


TOKEN_EXPIRE_DAYS = int(os.environ.get("TOKEN_EXPIRE_DAYS", "30"))
