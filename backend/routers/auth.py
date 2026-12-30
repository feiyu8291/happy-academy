from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel

from schemas.auth import (
    AuthTokenResponse,
    ExamSubmitRequest,
    LoginRequest,
    RegisterRequest,
    UserResponse,
    UserUpdateRequest,
)
from services.auth_service import (
    get_current_user,
    get_user_stats,
    login_user,
    record_study_heartbeat,
    register_user,
    update_user_profile,
)
from services.leveling_service import (
    generate_exam_questions,
    get_subject_assessment,
    submit_exam_result,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=AuthTokenResponse)
async def register(payload: RegisterRequest):
    return await register_user(payload)


@router.post("/login", response_model=AuthTokenResponse)
async def login(payload: LoginRequest):
    return await login_user(payload)


@router.get("/me", response_model=UserResponse)
async def me(current_user=Depends(get_current_user)):
    return current_user


@router.patch("/me", response_model=UserResponse)
async def update_me(payload: UserUpdateRequest, current_user=Depends(get_current_user)):
    return await update_user_profile(current_user["id"], payload)


@router.get("/me/stats")
async def my_stats(current_user=Depends(get_current_user)):
    stats = await get_user_stats(current_user["id"])
    return {"user": current_user, **stats}


class StudyHeartbeatRequest(BaseModel):
    seconds: int = 30


@router.post("/me/study-heartbeat")
async def study_heartbeat(
    payload: StudyHeartbeatRequest,
    current_user=Depends(get_current_user),
):
    today_seconds = await record_study_heartbeat(current_user["id"], payload.seconds)
    return {"today_seconds": today_seconds}


@router.get("/me/wrong-practice")
async def get_wrong_practice(
    subject: str = Query(None),
    current_user=Depends(get_current_user),
):
    stats = await get_user_stats(current_user["id"])
    items = stats["wrong_items"]
    if subject in ("math", "english", "chinese"):
        items = [x for x in items if x["subject"] == subject]
    return {"items": items, "target_streak": stats["target_streak"]}


@router.get("/me/assessment")
async def my_assessment(current_user=Depends(get_current_user)):
    levels = current_user["subject_levels"]
    math_assess = await get_subject_assessment(
        current_user["id"], "math", levels.get("math", "K1")
    )
    eng_assess = await get_subject_assessment(
        current_user["id"], "english", levels.get("english", "K1")
    )
    cn_assess = await get_subject_assessment(
        current_user["id"], "chinese", levels.get("chinese", "K1")
    )
    return {"math": math_assess, "english": eng_assess, "chinese": cn_assess}


@router.get("/me/exam")
async def start_exam(
    subject: str = Query(..., pattern="^(math|english|chinese)$"),
    level_code: str = Query("K1"),
    current_user=Depends(get_current_user),
):
    return await generate_exam_questions(subject, level_code)


@router.post("/me/exam/submit")
async def submit_exam(
    payload: ExamSubmitRequest,
    current_user=Depends(get_current_user),
):
    return await submit_exam_result(
        user_id=current_user["id"],
        subject=payload.subject,
        raw_level_code=payload.level_code,
        score=payload.score,
        total=payload.total,
    )
