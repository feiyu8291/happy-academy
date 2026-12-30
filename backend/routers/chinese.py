from typing import Optional
from fastapi import APIRouter, Depends, Query

from core.config import get_mount_dir
from schemas.practice import PracticeSubmitRequest
from services.auth_service import get_current_user, record_practice_and_reward
from subjects.chinese_engine import (
    COMPOUND_FINALS,
    HANZI_BANK,
    INITIALS,
    POEMS_CACHE,
    SIMPLE_FINALS,
    chinese_engine,
)

router = APIRouter(prefix="/api/chinese", tags=["chinese"])


@router.get("/questions")
async def get_chinese_questions(
    level_code: str = Query("K1"),
    count: int = Query(10, ge=1, le=30),
    mode: Optional[str] = Query(None),
    current_user=Depends(get_current_user),
):
    questions = chinese_engine.generate_questions(level_code=level_code, count=count, mode=mode)
    return {"questions": questions}


@router.post("/submit")
async def submit_chinese_answer(
    payload: PracticeSubmitRequest,
    current_user=Depends(get_current_user),
):
    return await record_practice_and_reward(
        user_id=current_user["id"],
        subject="chinese",
        level_code=payload.level_code,
        item_key=payload.item_key,
        question_payload=payload.question_payload,
        is_correct=payload.is_correct,
    )


@router.get("/poems")
async def list_poems(
    grade: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    source: Optional[str] = Query(None),
    theme: Optional[str] = Query(None),
    current_user=Depends(get_current_user),
):
    items = POEMS_CACHE
    if grade and grade != "ALL":
        items = [p for p in items if p.get("grade") == grade or p.get("level_code") == grade]
    if source and source != "ALL":
        items = [p for p in items if p.get("source_tag") == source]
    if theme and theme != "ALL":
        items = [p for p in items if p.get("theme_tag") == theme]
    if q and q.strip():
        kw = q.strip()
        items = [
            p
            for p in items
            if kw in p.get("title", "") or kw in p.get("author", "") or any(kw in ln.get("text", "") for ln in p.get("lines", []))
        ]
    poem_audio_dir = get_mount_dir() / "poem_audio"
    enriched = []
    for p in items:
        audio_url = None
        if poem_audio_dir.exists():
            for cand in (f"{p.get('id')}.mp3", f"{p.get('title')}.mp3"):
                if (poem_audio_dir / cand).exists():
                    audio_url = f"/media/poem_audio/{cand}"
                    break
        enriched.append({**p, "audio_url": audio_url} if audio_url else p)
    return {"total": len(POEMS_CACHE), "poems": enriched}


@router.get("/pinyin-chart")
async def get_pinyin_chart(current_user=Depends(get_current_user)):
    return {
        "simple_finals": SIMPLE_FINALS,
        "initials": INITIALS,
        "compound_finals": COMPOUND_FINALS,
        "hanzi": HANZI_BANK,
    }
