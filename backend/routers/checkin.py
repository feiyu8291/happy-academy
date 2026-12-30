from typing import Dict
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel

from services.auth_service import get_current_user
from services.checkin_service import (
    award_checkin_review_bonus,
    complete_daily_checkin,
    exchange_makeup_card,
    generate_daily_tasks,
    get_checkin_month_days,
    get_checkin_status,
    makeup_checkin,
    use_streak_freeze,
)

router = APIRouter(prefix="/api/checkin", tags=["checkin"])


class CheckinCompleteRequest(BaseModel):
    mode: str = "progress"
    completed_count: int = 9
    target_count: int = 9
    subject_correct: Dict[str, int] = {}


class MakeupCheckinRequest(BaseModel):
    target_date: str


@router.get("/status")
async def checkin_status(current_user=Depends(get_current_user)):
    return await get_checkin_status(current_user["id"])


@router.get("/month")
async def checkin_month_days(
    month: str = Query(..., pattern=r"^\d{4}-\d{2}$"),
    current_user=Depends(get_current_user),
):
    try:
        return await get_checkin_month_days(current_user["id"], month)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/tasks")
async def checkin_tasks(
    mode: str = Query("progress", pattern="^(progress|random)$"),
    current_user=Depends(get_current_user),
):
    return await generate_daily_tasks(current_user, mode=mode)


@router.post("/complete")
async def checkin_complete(
    payload: CheckinCompleteRequest,
    current_user=Depends(get_current_user),
):
    return await complete_daily_checkin(
        user_id=current_user["id"],
        mode=payload.mode,
        completed_count=payload.completed_count,
        target_count=payload.target_count,
        subject_correct=payload.subject_correct,
    )


@router.post("/freeze")
async def checkin_freeze(current_user=Depends(get_current_user)):
    try:
        return await use_streak_freeze(current_user["id"])
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/makeup")
async def checkin_makeup(payload: MakeupCheckinRequest, current_user=Depends(get_current_user)):
    try:
        return await makeup_checkin(current_user["id"], payload.target_date)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/exchange-card")
async def checkin_exchange_card(current_user=Depends(get_current_user)):
    try:
        return await exchange_makeup_card(current_user["id"])
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/review-bonus")
async def checkin_review_bonus(current_user=Depends(get_current_user)):
    return await award_checkin_review_bonus(current_user["id"])
