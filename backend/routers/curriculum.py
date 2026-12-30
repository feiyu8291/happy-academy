from typing import Any, Dict, List
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel

from db.database import get_db
from services.auth_service import get_current_user
from services.stage_service import (
    evaluate_placement_quiz,
    generate_placement_quiz,
    get_stage_map,
    get_stage_questions,
    submit_stage_result,
)

router = APIRouter(prefix="/api/curriculum", tags=["curriculum"])


class StageSubmitRequest(BaseModel):
    subject: str
    level_code: str
    stage_code: str
    score: int
    total: int


class PlacementSubmitRequest(BaseModel):
    subject: str
    answers: List[Dict[str, Any]]


@router.get("")
async def list_curriculum():
    conn = await get_db()
    try:
        cursor = await conn.execute(
            """
            SELECT subject, level_code, display_name, description, is_enabled, sort_order
            FROM curriculum_levels
            ORDER BY subject ASC, sort_order ASC
            """
        )
        rows = await cursor.fetchall()
        grouped = {}
        for r in rows:
            subj = r["subject"]
            grouped.setdefault(subj, []).append(
                {
                    "subject": subj,
                    "level_code": r["level_code"],
                    "display_name": r["display_name"],
                    "description": r["description"],
                    "is_enabled": bool(r["is_enabled"]),
                    "sort_order": r["sort_order"],
                }
            )
        return grouped
    finally:
        await conn.close()


@router.get("/stages")
async def get_stages(
    subject: str = Query(..., pattern="^(math|chinese|english)$"),
    current_user=Depends(get_current_user),
):
    return await get_stage_map(current_user["id"], subject)


@router.get("/stages/questions")
async def get_stage_quiz_questions(
    subject: str = Query(..., pattern="^(math|chinese|english)$"),
    level_code: str = Query(...),
    stage_code: str = Query(...),
    current_user=Depends(get_current_user),
):
    return await get_stage_questions(subject, level_code, stage_code)


@router.post("/stages/submit")
async def post_stage_submit(
    payload: StageSubmitRequest,
    current_user=Depends(get_current_user),
):
    return await submit_stage_result(
        user_id=current_user["id"],
        subject=payload.subject,
        level_code=payload.level_code,
        stage_code=payload.stage_code,
        score=payload.score,
        total=payload.total,
    )


@router.get("/placement")
async def get_placement(
    subject: str = Query(..., pattern="^(math|chinese|english)$"),
    current_user=Depends(get_current_user),
):
    return await generate_placement_quiz(subject)


@router.post("/placement/submit")
async def post_placement_submit(
    payload: PlacementSubmitRequest,
    current_user=Depends(get_current_user),
):
    return await evaluate_placement_quiz(
        user_id=current_user["id"],
        subject=payload.subject,
        answers=payload.answers,
    )
