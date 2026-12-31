from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from core.config import get_media_dir, get_mount_dir, get_static_dir
from db.database import ensure_dirs, init_db
from routers import auth, checkin, chinese, curriculum, english, math


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(title="Kids Study Home Service", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ensure_dirs()
pinyin_static_dir = get_static_dir() / "pinyin_audio"
if pinyin_static_dir.exists():
    app.mount("/media/pinyin_audio", StaticFiles(directory=str(pinyin_static_dir)), name="pinyin_audio")
poem_mount_dir = get_mount_dir() / "poem_audio"
if poem_mount_dir.exists():
    app.mount("/media/poem_audio", StaticFiles(directory=str(poem_mount_dir)), name="poem_audio")
rmb_mount_dir = get_mount_dir() / "rmb"
if rmb_mount_dir.exists():
    app.mount("/media/rmb", StaticFiles(directory=str(rmb_mount_dir)), name="rmb")
app.mount("/media", StaticFiles(directory=str(get_media_dir())), name="media")

app.include_router(auth.router)
app.include_router(curriculum.router)
app.include_router(math.router)
app.include_router(english.router)
app.include_router(chinese.router)
app.include_router(checkin.router)


@app.get("/api/health")
async def health():
    return {"status": "ok"}


FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(FRONTEND_DIST / "index.html"))
