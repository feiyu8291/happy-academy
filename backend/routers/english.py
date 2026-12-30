import json
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from db.database import get_db
from schemas.english import ScenarioCreate, TTSRequest, WordCreate
from schemas.practice import PracticeSubmitRequest
from services.auth_service import get_current_user, record_practice_and_reward
from services.tts_service import get_or_create_tts_audio

router = APIRouter(prefix="/api/english", tags=["english"])

LEGACY_LEVEL_MAP = {
    "Pre-A1-0": "K2",
    "Pre-A1-1": "K3",
}


def _normalize_level(level_code: Optional[str]) -> Optional[str]:
    if not level_code:
        return None
    return LEGACY_LEVEL_MAP.get(level_code, level_code)


@router.get("/words")
async def list_words(
    level_code: Optional[str] = Query(None),
    current_user=Depends(get_current_user),
):
    uid = current_user["id"]
    normalized = _normalize_level(level_code)
    conn = await get_db()
    try:
        if normalized:
            cursor = await conn.execute(
                """
                SELECT * FROM english_words
                WHERE (owner_id IS NULL OR owner_id = ?) AND level_code = ?
                ORDER BY id ASC
                """,
                (uid, normalized),
            )
        else:
            cursor = await conn.execute(
                """
                SELECT * FROM english_words
                WHERE owner_id IS NULL OR owner_id = ?
                ORDER BY level_code ASC, id ASC
                """,
                (uid,),
            )
        return [dict(r) for r in await cursor.fetchall()]
    finally:
        await conn.close()


@router.post("/words")
async def create_word(
    payload: WordCreate,
    current_user=Depends(get_current_user),
):
    audio_url = await get_or_create_tts_audio(payload.word, "en") or ""
    conn = await get_db()
    try:
        cursor = await conn.execute(
            """
            INSERT INTO english_words
            (owner_id, level_code, category, word, meaning_zh, example_sentence, emoji, audio_url)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                current_user["id"],
                payload.level_code,
                payload.category,
                payload.word.strip(),
                payload.meaning_zh.strip(),
                payload.example_sentence.strip(),
                payload.emoji,
                audio_url,
            ),
        )
        await conn.commit()
        row = await (
            await conn.execute("SELECT * FROM english_words WHERE id = ?", (cursor.lastrowid,))
        ).fetchone()
        return dict(row)
    finally:
        await conn.close()


@router.delete("/words/{word_id}")
async def delete_word(
    word_id: int,
    current_user=Depends(get_current_user),
):
    conn = await get_db()
    try:
        row = await (
            await conn.execute("SELECT owner_id FROM english_words WHERE id = ?", (word_id,))
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="词条不存在")
        if row["owner_id"] is None:
            raise HTTPException(status_code=403, detail="系统内置基础词库不可删除")
        if row["owner_id"] != current_user["id"]:
            raise HTTPException(status_code=403, detail="无权删除其他用户的词条")

        await conn.execute("DELETE FROM english_words WHERE id = ?", (word_id,))
        await conn.commit()
        return {"ok": True}
    finally:
        await conn.close()


@router.get("/scenarios")
async def list_scenarios(
    level_code: Optional[str] = Query(None),
    current_user=Depends(get_current_user),
):
    uid = current_user["id"]
    normalized = _normalize_level(level_code)
    conn = await get_db()
    try:
        if normalized:
            cursor = await conn.execute(
                """
                SELECT * FROM english_scenarios
                WHERE (owner_id IS NULL OR owner_id = ?) AND level_code = ?
                ORDER BY sort_order ASC, id ASC
                """,
                (uid, normalized),
            )
        else:
            cursor = await conn.execute(
                """
                SELECT * FROM english_scenarios
                WHERE owner_id IS NULL OR owner_id = ?
                ORDER BY sort_order ASC, id ASC
                """,
                (uid,),
            )
        rows = await cursor.fetchall()
        return [
            {
                "id": r["id"],
                "owner_id": r["owner_id"],
                "level_code": r["level_code"],
                "title": r["title"],
                "scene_emoji": r["scene_emoji"],
                "image_url": r["image_url"],
                "turns": json.loads(r["turns_json"]),
            }
            for r in rows
        ]
    finally:
        await conn.close()


@router.post("/scenarios")
async def create_scenario(
    payload: ScenarioCreate,
    current_user=Depends(get_current_user),
):
    turns_data = [t.model_dump() for t in payload.turns]
    for turn in turns_data:
        await get_or_create_tts_audio(turn["prompt"], "en")
        for opt in turn["options"]:
            await get_or_create_tts_audio(opt["text"], "en")

    conn = await get_db()
    try:
        cursor = await conn.execute(
            """
            INSERT INTO english_scenarios (owner_id, level_code, title, scene_emoji, turns_json, sort_order)
            VALUES (?, ?, ?, ?, ?, 100)
            """,
            (
                current_user["id"],
                payload.level_code,
                payload.title.strip(),
                payload.scene_emoji,
                json.dumps(turns_data, ensure_ascii=False),
            ),
        )
        await conn.commit()
        return {"id": cursor.lastrowid, "ok": True}
    finally:
        await conn.close()


@router.post("/tts")
async def synthesize_tts(
    payload: TTSRequest,
    current_user=Depends(get_current_user),
):
    audio_url = await get_or_create_tts_audio(payload.text, payload.lang)
    return {"audio_url": audio_url, "fallback_text": payload.text}


@router.post("/submit")
async def submit_english_answer(
    payload: PracticeSubmitRequest,
    current_user=Depends(get_current_user),
):
    result = await record_practice_and_reward(
        user_id=current_user["id"],
        subject="english",
        level_code=payload.level_code,
        item_key=payload.item_key,
        question_payload=payload.question_payload,
        is_correct=payload.is_correct,
    )
    return {"ok": True, **result}
