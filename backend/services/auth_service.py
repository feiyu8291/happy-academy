import json
from datetime import date, timedelta
from typing import Any, Dict, Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from core.config import TOKEN_EXPIRE_DAYS
from core.security import create_access_token, decode_access_token, hash_password, verify_password
from db.database import get_db, now_iso
from schemas.auth import LoginRequest, RegisterRequest, UserUpdateRequest

bearer_scheme = HTTPBearer(auto_error=False)


def row_to_user(row) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "phone": row["phone"],
        "name": row["name"],
        "avatar": row["avatar"],
        "stars": row["stars"],
        "daily_limit": row["daily_limit"],
        "subject_levels": json.loads(row["subject_levels"]),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


async def register_user(payload: RegisterRequest) -> Dict[str, Any]:
    phone = payload.phone.strip()
    conn = await get_db()
    try:
        existing = await (
            await conn.execute("SELECT id FROM users WHERE phone = ?", (phone,))
        ).fetchone()
        if existing:
            raise HTTPException(status_code=400, detail="该手机号已注册，请直接登录")

        now = now_iso()
        pw_hash = hash_password(payload.password)
        initial_levels = {"math": "K1", "english": "K1", "chinese": "K1"}
        cursor = await conn.execute(
            """
            INSERT INTO users
            (phone, password_hash, name, avatar, stars, daily_limit, subject_levels, created_at, updated_at)
            VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?)
            """,
            (
                phone,
                pw_hash,
                payload.name.strip(),
                payload.avatar,
                payload.daily_limit,
                json.dumps(initial_levels, ensure_ascii=False),
                now,
                now,
            ),
        )
        await conn.commit()
        row = await (
            await conn.execute("SELECT * FROM users WHERE id = ?", (cursor.lastrowid,))
        ).fetchone()
        user = row_to_user(row)
        token = create_access_token(user["id"], user["phone"], TOKEN_EXPIRE_DAYS)
        return {"access_token": token, "token_type": "bearer", "user": user}
    finally:
        await conn.close()


async def login_user(payload: LoginRequest) -> Dict[str, Any]:
    phone = payload.phone.strip()
    conn = await get_db()
    try:
        row = await (
            await conn.execute("SELECT * FROM users WHERE phone = ?", (phone,))
        ).fetchone()
        if not row or not verify_password(payload.password, row["password_hash"]):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="手机号或密码错误")

        user = row_to_user(row)
        token = create_access_token(user["id"], user["phone"], TOKEN_EXPIRE_DAYS)
        return {"access_token": token, "token_type": "bearer", "user": user}
    finally:
        await conn.close()


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Dict[str, Any]:
    if not credentials or not credentials.credentials:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="未登录或登录已过期")

    decoded = decode_access_token(credentials.credentials)
    if not decoded or "sub" not in decoded:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="登录凭证无效")

    user_id = int(decoded["sub"])
    conn = await get_db()
    try:
        row = await (await conn.execute("SELECT * FROM users WHERE id = ?", (user_id,))).fetchone()
        if not row:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="用户不存在")
        return row_to_user(row)
    finally:
        await conn.close()


async def update_user_profile(user_id: int, payload: UserUpdateRequest) -> Dict[str, Any]:
    conn = await get_db()
    try:
        row = await (await conn.execute("SELECT * FROM users WHERE id = ?", (user_id,))).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="用户不存在")

        new_pw_hash = row["password_hash"]
        if payload.new_password:
            if not payload.old_password or not verify_password(payload.old_password, row["password_hash"]):
                raise HTTPException(status_code=400, detail="原密码不正确")
            new_pw_hash = hash_password(payload.new_password)

        current_levels = json.loads(row["subject_levels"])
        if payload.subject_levels is not None:
            current_levels.update(payload.subject_levels)

        await conn.execute(
            """
            UPDATE users
            SET name = ?, avatar = ?, daily_limit = ?, subject_levels = ?, password_hash = ?, updated_at = ?
            WHERE id = ?
            """,
            (
                payload.name.strip() if payload.name else row["name"],
                payload.avatar if payload.avatar else row["avatar"],
                payload.daily_limit if payload.daily_limit is not None else row["daily_limit"],
                json.dumps(current_levels, ensure_ascii=False),
                new_pw_hash,
                now_iso(),
                user_id,
            ),
        )
        await conn.commit()
        updated = await (await conn.execute("SELECT * FROM users WHERE id = ?", (user_id,))).fetchone()
        return row_to_user(updated)
    finally:
        await conn.close()


MASTERY_STREAK_TARGET = 3


async def record_practice_and_reward(
    user_id: int,
    subject: str,
    level_code: str,
    item_key: str,
    question_payload: Dict[str, Any],
    is_correct: bool,
) -> Dict[str, Any]:
    conn = await get_db()
    try:
        row = await (await conn.execute("SELECT stars FROM users WHERE id = ?", (user_id,))).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="用户不存在")

        now = now_iso()
        snapshot_json = json.dumps(question_payload, ensure_ascii=False)
        await conn.execute(
            """
            INSERT INTO practice_records
            (user_id, subject, level_code, item_key, question_payload, is_correct, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (user_id, subject, level_code, item_key, snapshot_json, 1 if is_correct else 0, now),
        )

        # Update wrong_book mastery state
        wb_row = await (
            await conn.execute(
                """
                SELECT id, wrong_count, streak_correct, mastered
                FROM wrong_book
                WHERE user_id = ? AND subject = ? AND level_code = ? AND item_key = ?
                """,
                (user_id, subject, level_code, item_key),
            )
        ).fetchone()

        mastered_item = False
        streak_correct = 0

        if not is_correct:
            if wb_row:
                await conn.execute(
                    """
                    UPDATE wrong_book
                    SET wrong_count = wrong_count + 1, streak_correct = 0, mastered = 0,
                        question_snapshot = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (snapshot_json, now, wb_row["id"]),
                )
            else:
                await conn.execute(
                    """
                    INSERT INTO wrong_book
                    (user_id, subject, level_code, item_key, question_snapshot, wrong_count, streak_correct, mastered, updated_at)
                    VALUES (?, ?, ?, ?, ?, 1, 0, 0, ?)
                    """,
                    (user_id, subject, level_code, item_key, snapshot_json, now),
                )
        else:
            if wb_row and wb_row["mastered"] == 0:
                streak_correct = wb_row["streak_correct"] + 1
                is_mastered = 1 if streak_correct >= MASTERY_STREAK_TARGET else 0
                mastered_item = bool(is_mastered)
                await conn.execute(
                    """
                    UPDATE wrong_book
                    SET streak_correct = ?, mastered = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (streak_correct, is_mastered, now, wb_row["id"]),
                )

        stars = row["stars"]
        if is_correct:
            stars += 1
            await conn.execute(
                "UPDATE users SET stars = ?, updated_at = ? WHERE id = ?",
                (stars, now, user_id),
            )
        await conn.commit()
        return {
            "stars": stars,
            "streak_correct": streak_correct,
            "target_streak": MASTERY_STREAK_TARGET,
            "mastered_item": mastered_item,
        }
    finally:
        await conn.close()


async def get_user_stats(user_id: int) -> Dict[str, Any]:
    conn = await get_db()
    try:
        c_total = await conn.execute(
            """
            SELECT subject, COUNT(*) as total, SUM(is_correct) as correct
            FROM practice_records
            WHERE user_id = ?
            GROUP BY subject
            """,
            (user_id,),
        )
        by_subject = [
            {"subject": r["subject"], "total": r["total"], "correct": r["correct"] or 0}
            for r in await c_total.fetchall()
        ]

        c_wrong = await conn.execute(
            """
            SELECT id, subject, level_code, item_key, question_snapshot, wrong_count, streak_correct, updated_at
            FROM wrong_book
            WHERE user_id = ? AND mastered = 0
            ORDER BY updated_at DESC, id DESC
            LIMIT 50
            """,
            (user_id,),
        )
        wrong_items = [
            {
                "id": r["id"],
                "subject": r["subject"],
                "level_code": r["level_code"],
                "item_key": r["item_key"],
                "question_payload": json.loads(r["question_snapshot"]),
                "wrong_count": r["wrong_count"],
                "streak_correct": r["streak_correct"],
                "target_streak": MASTERY_STREAK_TARGET,
            }
            for r in await c_wrong.fetchall()
        ]

        c_mastered = await conn.execute(
            "SELECT COUNT(*) FROM wrong_book WHERE user_id = ? AND mastered = 1",
            (user_id,),
        )
        mastered_count = (await c_mastered.fetchone())[0]

        today = date.today()
        today_str = today.isoformat()
        c_study = await conn.execute(
            "SELECT study_date, seconds FROM user_study_daily WHERE user_id = ?",
            (user_id,),
        )
        study_rows = await c_study.fetchall()
        study_map = {r["study_date"]: int(r["seconds"] or 0) for r in study_rows}
        recent_7_days = []
        week_seconds = 0
        for offset in range(6, -1, -1):
            d = today - timedelta(days=offset)
            d_str = d.isoformat()
            sec = study_map.get(d_str, 0)
            week_seconds += sec
            recent_7_days.append(
                {
                    "date": d_str,
                    "label": "今天" if offset == 0 else f"{d.month}/{d.day}",
                    "seconds": sec,
                }
            )
        study_time = {
            "today_seconds": study_map.get(today_str, 0),
            "week_seconds": week_seconds,
            "total_seconds": sum(study_map.values()),
            "recent_7_days": recent_7_days,
        }

        return {
            "by_subject": by_subject,
            "wrong_items": wrong_items,
            "mastered_count": mastered_count,
            "target_streak": MASTERY_STREAK_TARGET,
            "study_time": study_time,
        }
    finally:
        await conn.close()


async def record_study_heartbeat(user_id: int, seconds: int) -> int:
    delta = max(1, min(120, int(seconds)))
    today_str = date.today().isoformat()
    conn = await get_db()
    try:
        await conn.execute(
            """
            INSERT INTO user_study_daily (user_id, study_date, seconds)
            VALUES (?, ?, ?)
            ON CONFLICT(user_id, study_date)
            DO UPDATE SET seconds = seconds + excluded.seconds
            """,
            (user_id, today_str, delta),
        )
        await conn.commit()
        row = await (
            await conn.execute(
                "SELECT seconds FROM user_study_daily WHERE user_id = ? AND study_date = ?",
                (user_id, today_str),
            )
        ).fetchone()
        return int(row["seconds"]) if row else delta
    finally:
        await conn.close()
