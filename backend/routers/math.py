from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from schemas.practice import PracticeSubmitRequest
from services.auth_service import get_current_user, get_user_stats, record_practice_and_reward
from subjects.base import subject_registry
import subjects.math_engine  # noqa: F401  Ensure registration

router = APIRouter(prefix="/api/math", tags=["math"])


@router.get("/questions")
async def get_math_questions(
    level_code: str = Query("K1"),
    count: int = Query(10, ge=1, le=30),
    mode: Optional[str] = Query(None),
    current_user=Depends(get_current_user),
):
    engine = subject_registry.get("math")
    if not engine:
        raise HTTPException(status_code=500, detail="Math engine not registered")
    try:
        questions = engine.generate_questions(level_code=level_code, count=count, mode=mode)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"level_code": level_code, "questions": questions}


@router.get("/wrong-review")
async def get_wrong_review(
    level_code: str = Query("K1"),
    count: int = Query(10, ge=1, le=30),
    current_user=Depends(get_current_user),
):
    """Return practice questions weighted by user's historical wrong items (fallback to fresh batch)."""
    stats = await get_user_stats(current_user["id"])
    wrong_math = [w for w in stats["wrong_items"] if w["subject"] == "math"]
    engine = subject_registry.get("math")
    if not engine:
        raise HTTPException(status_code=500, detail="Math engine not registered")
    fresh = engine.generate_questions(level_code=level_code, count=count)
    return {
        "level_code": level_code,
        "wrong_count": len(wrong_math),
        "questions": fresh,
    }


@router.post("/submit")
async def submit_math_answer(
    payload: PracticeSubmitRequest,
    current_user=Depends(get_current_user),
):
    result = await record_practice_and_reward(
        user_id=current_user["id"],
        subject="math",
        level_code=payload.level_code,
        item_key=payload.item_key,
        question_payload=payload.question_payload,
        is_correct=payload.is_correct,
    )
    return {"ok": True, **result}
