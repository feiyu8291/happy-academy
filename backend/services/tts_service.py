import hashlib
import os
from pathlib import Path
from typing import Optional
import edge_tts

from core.config import get_media_dir

DEFAULT_EN_VOICE = "en-US-AnaNeural"
DEFAULT_ZH_VOICE = "zh-CN-XiaoxiaoNeural"
MAX_CACHE_FILES = 20_000
MAX_CACHE_BYTES = 1024 * 1024 * 1024  # 1 GB
_PRUNE_INTERVAL_WRITES = 20
_write_counter = 0


def _audio_cache_path(text: str, lang: str) -> Path:
    digest = hashlib.sha256(f"{lang}:{text.strip()}".encode("utf-8")).hexdigest()[:20]
    return get_media_dir() / "audio" / f"{lang}_{digest}.mp3"


def _prune_audio_cache(audio_dir: Path) -> None:
    try:
        entries = []
        total_bytes = 0
        for p in audio_dir.glob("*.mp3"):
            try:
                st = p.stat()
                entries.append((p, st.st_mtime, st.st_size))
                total_bytes += st.st_size
            except OSError:
                continue

        if len(entries) <= MAX_CACHE_FILES and total_bytes <= MAX_CACHE_BYTES:
            return

        entries.sort(key=lambda item: item[1])  # oldest first
        remaining = len(entries)
        for p, _mtime, size in entries:
            if remaining <= MAX_CACHE_FILES and total_bytes <= MAX_CACHE_BYTES:
                break
            try:
                p.unlink(missing_ok=True)
                remaining -= 1
                total_bytes -= size
            except OSError:
                continue
    except Exception:
        pass


async def get_or_create_tts_audio(text: str, lang: str = "en") -> Optional[str]:
    global _write_counter
    cleaned = text.strip()
    if not cleaned:
        return None

    target_path = _audio_cache_path(cleaned, lang)
    target_path.parent.mkdir(parents=True, exist_ok=True)
    if target_path.exists() and target_path.stat().st_size > 0:
        try:
            os.utime(target_path, None)
        except OSError:
            pass
        return f"/media/audio/{target_path.name}"

    voice = DEFAULT_ZH_VOICE if lang == "zh" else DEFAULT_EN_VOICE
    try:
        communicate = edge_tts.Communicate(cleaned, voice)
        await communicate.save(str(target_path))
        if target_path.exists() and target_path.stat().st_size > 0:
            _write_counter += 1
            if _write_counter % _PRUNE_INTERVAL_WRITES == 0:
                _prune_audio_cache(target_path.parent)
            return f"/media/audio/{target_path.name}"
    except Exception:
        if target_path.exists():
            target_path.unlink(missing_ok=True)
        return None
    return None
