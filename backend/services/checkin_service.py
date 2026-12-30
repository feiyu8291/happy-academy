import random
from datetime import date, timedelta
from typing import Any, Dict, List

from db.database import get_db, now_iso
from services.stage_service import (
    advance_stage_from_checkin,
    get_next_stage_for_subject,
    get_stage_questions,
)
from subjects.base import subject_registry
import subjects.math_engine  # noqa: F401
import subjects.chinese_engine  # noqa: F401

BADGE_DEFS = [
    {"code": "first_checkin", "title": "初出茅庐", "desc": "完成第 1 次每日打卡", "emoji": "🌱", "days": 1, "metric": "streak"},
    {"code": "streak_3", "title": "三日连胜", "desc": "连续打卡达到 3 天", "emoji": "🔥", "days": 3, "metric": "streak"},
    {"code": "streak_7", "title": "七日小达人", "desc": "连续打卡达到 7 天", "emoji": "⭐", "days": 7, "metric": "streak"},
    {"code": "streak_14", "title": "半月坚持王", "desc": "连续打卡达到 14 天", "emoji": "🏅", "days": 14, "metric": "streak"},
    {"code": "streak_21", "title": "习惯养成官", "desc": "连续打卡达到 21 天", "emoji": "🎯", "days": 21, "metric": "streak"},
    {"code": "streak_30", "title": "月度小学霸", "desc": "连续打卡达到 30 天", "emoji": "👑", "days": 30, "metric": "streak"},
    {"code": "total_60", "title": "两月探索家", "desc": "累计打卡达到 60 天", "emoji": "🚀", "days": 60, "metric": "total"},
    {"code": "total_100", "title": "百日小博士", "desc": "累计打卡达到 100 天", "emoji": "🎓", "days": 100, "metric": "total"},
    {"code": "total_180", "title": "年度小院士", "desc": "累计打卡达到 180 天", "emoji": "🏆", "days": 180, "metric": "total"},
]


MAX_MAKEUP_CARDS = 3
EXCHANGE_CARD_STARS = 15
HIGH_SCORE_THRESHOLD = 8
HIGH_SCORE_TARGET = 3


def _prev_month_first(today: date) -> date:
    if today.month == 1:
        return date(today.year - 1, 12, 1)
    return date(today.year, today.month - 1, 1)


def _iso_week_key(d: date) -> str:
    iso = d.isocalendar()
    return f"{iso[0]}-W{iso[1]:02d}"


async def _sync_badges(conn, user_id: int, streak: int, total_days: int, now: str) -> List[str]:
    newly_unlocked: List[str] = []
    for b in BADGE_DEFS:
        current_val = total_days if b.get("metric") == "total" else streak
        if current_val >= b["days"]:
            cur = await conn.execute(
                "INSERT OR IGNORE INTO user_badges (user_id, badge_code, unlocked_at) VALUES (?, ?, ?)",
                (user_id, b["code"], now),
            )
            if cur.rowcount > 0:
                newly_unlocked.append(b["title"])
    return newly_unlocked


def _compute_streak(done_dates: set, today: date) -> int:
    streak = 0
    cursor = today if today.isoformat() in done_dates else today - timedelta(days=1)
    while cursor.isoformat() in done_dates:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


async def get_checkin_status(user_id: int) -> Dict[str, Any]:
    today = date.today()
    today_str = today.isoformat()
    yesterday_str = (today - timedelta(days=1)).isoformat()
    month_prefix = today_str[:7]
    prev_first = _prev_month_first(today)
    prev_month_prefix = prev_first.isoformat()[:7]
    week_key = _iso_week_key(today)

    conn = await get_db()
    try:
        user_row = await (
            await conn.execute(
                "SELECT stars, makeup_cards, high_score_count, last_card_exchange_week FROM users WHERE id = ?",
                (user_id,),
            )
        ).fetchone()
        stars = int(user_row["stars"]) if user_row else 0
        makeup_cards = int(user_row["makeup_cards"]) if user_row else 0
        high_score_count = int(user_row["high_score_count"]) if user_row else 0
        last_ex_week = user_row["last_card_exchange_week"] if user_row else ""

        rows = await (
            await conn.execute(
                "SELECT * FROM daily_checkins WHERE user_id = ? ORDER BY checkin_date ASC",
                (user_id,),
            )
        ).fetchall()
        records = [dict(r) for r in rows]
        done_dates = {r["checkin_date"] for r in records if r["is_completed"] or r["is_freeze"]}
        today_rec = next((r for r in records if r["checkin_date"] == today_str), None)

        streak = _compute_streak(done_dates, today)
        two_days_ago_str = (today - timedelta(days=2)).isoformat()
        can_freeze_yesterday = (
            yesterday_str not in done_dates
            and two_days_ago_str in done_dates
            and makeup_cards > 0
        )

        month_days = [
            {"date": r["checkin_date"], "is_freeze": bool(r["is_freeze"]), "mode": r["mode"]}
            for r in records
            if r["checkin_date"].startswith(month_prefix) and (r["is_completed"] or r["is_freeze"])
        ]
        prev_month_days = [
            {"date": r["checkin_date"], "is_freeze": bool(r["is_freeze"]), "mode": r["mode"]}
            for r in records
            if r["checkin_date"].startswith(prev_month_prefix) and (r["is_completed"] or r["is_freeze"])
        ]

        badge_rows = await (
            await conn.execute(
                "SELECT badge_code, unlocked_at FROM user_badges WHERE user_id = ?",
                (user_id,),
            )
        ).fetchall()
        unlocked_map = {r["badge_code"]: r["unlocked_at"] for r in badge_rows}
        total_days = len(done_dates)
        badges = [
            {
                **b,
                "progress": min(b["days"], total_days if b.get("metric") == "total" else streak),
                "unlocked": b["code"] in unlocked_map,
                "unlocked_at": unlocked_map.get(b["code"]),
            }
            for b in BADGE_DEFS
        ]

        exchanged_this_week = last_ex_week == week_key
        can_exchange_card = (
            not exchanged_this_week
            and makeup_cards < MAX_MAKEUP_CARDS
            and stars >= EXCHANGE_CARD_STARS
        )

        return {
            "today": today_str,
            "today_completed": bool(today_rec and today_rec["is_completed"]),
            "today_mode": today_rec["mode"] if today_rec else "progress",
            "streak": streak,
            "total_days": total_days,
            "can_freeze_yesterday": can_freeze_yesterday,
            "makeup_cards": makeup_cards,
            "max_makeup_cards": MAX_MAKEUP_CARDS,
            "high_score_count": high_score_count,
            "high_score_target": HIGH_SCORE_TARGET,
            "exchange_card_stars": EXCHANGE_CARD_STARS,
            "exchanged_this_week": exchanged_this_week,
            "can_exchange_card": can_exchange_card,
            "prev_month_prefix": prev_month_prefix,
            "prev_month_days": prev_month_days,
            "month_days": month_days,
            "badges": badges,
        }
    finally:
        await conn.close()


async def generate_daily_tasks(user: Dict[str, Any], mode: str = "progress") -> Dict[str, Any]:
    """Generate 9 daily check-in tasks (3 per subject) plus 6 review pairs for post-checkin mini-games."""
    levels = user.get("subject_levels") or {}
    all_levels = ["K1", "K2", "K3", "G1", "G2"]
    stage_summary: Dict[str, Dict[str, str]] = {}

    if mode == "progress":
        for subj in ("math", "english", "chinese"):
            stage_summary[subj] = await get_next_stage_for_subject(user["id"], subj)

    def pick_level(subj: str) -> str:
        if mode == "progress" and subj in stage_summary:
            return stage_summary[subj]["level_code"]
        cur = levels.get(subj, "K1")
        if cur not in all_levels:
            cur = "K1"
        if mode == "random":
            return random.choice(all_levels)
        return cur

    math_engine = subject_registry.get("math")
    cn_engine = subject_registry.get("chinese")

    if mode == "progress" and "math" in stage_summary:
        m_res = await get_stage_questions("math", stage_summary["math"]["level_code"], stage_summary["math"]["stage_code"])
        math_qs = m_res.get("questions", [])[:3]
    else:
        math_qs = math_engine.generate_questions(pick_level("math"), count=3)
    for q in math_qs:
        q["subject"] = "math"

    if mode == "progress" and "chinese" in stage_summary:
        c_res = await get_stage_questions("chinese", stage_summary["chinese"]["level_code"], stage_summary["chinese"]["stage_code"])
        cn_qs = c_res.get("questions", [])[:3]
    else:
        cn_qs = cn_engine.generate_questions(pick_level("chinese"), count=3, mode="mixed")
    for q in cn_qs:
        q["subject"] = "chinese"

    # 3 English listen_pick questions
    eng_lvl = pick_level("english")
    if mode == "progress" and "english" in stage_summary:
        e_res = await get_stage_questions("english", stage_summary["english"]["level_code"], stage_summary["english"]["stage_code"])
        slice_words = e_res.get("words", [])
        pool_all = e_res.get("pool", []) or slice_words
        eng_qs: List[Dict[str, Any]] = []
        picked_eng = random.sample(slice_words, min(3, len(slice_words))) if slice_words else []
        for target in picked_eng:
            others = [w for w in pool_all if w["word"] != target["word"]]
            distractors = random.sample(others, min(3, len(others)))
            opts = [target] + distractors
            random.shuffle(opts)
            eng_qs.append(
                {
                    "subject": "english",
                    "level_code": eng_lvl,
                    "mode": "listen_pick",
                    "item_key": f"eng_checkin:{target['word']}",
                    "prompt": target["word"],
                    "meaning_zh": target.get("meaning_zh", ""),
                    "answer": target["word"],
                    "emoji": target["emoji"],
                    "options": [{"word": o["word"], "emoji": o["emoji"]} for o in opts],
                }
            )
    else:
        conn = await get_db()
        try:
            rows = await (
                await conn.execute(
                    "SELECT * FROM english_words WHERE level_code = ? ORDER BY RANDOM()",
                    (eng_lvl,),
                )
            ).fetchall()
            pool = [dict(r) for r in rows]
            if len(pool) < 4:
                pool = [dict(r) for r in await (await conn.execute("SELECT * FROM english_words ORDER BY RANDOM()")).fetchall()]

            eng_qs = []
            for i in range(min(3, len(pool))):
                target = pool[i]
                others = [w for w in pool if w["id"] != target["id"]]
                distractors = random.sample(others, min(3, len(others)))
                opts = [target] + distractors
                random.shuffle(opts)
                eng_qs.append(
                    {
                        "subject": "english",
                        "level_code": eng_lvl,
                        "mode": "listen_pick",
                        "item_key": f"eng_checkin:{target['word']}",
                        "prompt": target["word"],
                        "answer": target["word"],
                        "emoji": target["emoji"],
                        "options": [{"word": o["word"], "emoji": o["emoji"]} for o in opts],
                    }
                )
        finally:
            await conn.close()

    tasks = math_qs + eng_qs + cn_qs
    review_source = math_qs[:2] + eng_qs[:2] + cn_qs[:2]
    review_pairs: List[Dict[str, Any]] = []
    for idx, t in enumerate(review_source):
        subj = t.get("subject", "math")
        ans = str(t.get("answer", ""))
        if subj == "math":
            mode_name = str(t.get("mode", ""))
            if mode_name in ("count_match", "feed_animal") and ans.isdigit() and 1 <= int(ans) <= 10:
                vis_emoji = str(t.get("visual_emoji") or ("🍓" if mode_name == "feed_animal" else "🚗"))
                prompt_text = f"{vis_emoji * int(ans)} 有几个？"
            else:
                prompt_text = str(t.get("prompt", "")).replace("= ?", "").strip()
                if len(prompt_text) > 22:
                    prompt_text = prompt_text[:22] + "…"
            review_pairs.append(
                {"id": idx, "subject": subj, "prompt": prompt_text, "answer": ans, "emoji": "🔢"}
            )
        elif subj == "english":
            emoji = str(t.get("emoji", "📘"))
            meaning_zh = str(t.get("meaning_zh", "")).strip()
            prompt_text = f"{emoji} {meaning_zh}" if meaning_zh else emoji
            review_pairs.append(
                {
                    "id": idx,
                    "subject": subj,
                    "prompt": prompt_text,
                    "answer": ans,
                    "emoji": emoji,
                    "tts_text": ans,
                    "tts_lang": "en",
                }
            )
        else:
            emoji = str(t.get("emoji", "")).strip()
            prompt_text = str(t.get("prompt", ""))
            if len(prompt_text) > 16:
                prompt_text = prompt_text[:16] + "…"
            if emoji:
                prompt_text = f"{emoji} {prompt_text}"
            tts_text = str(t.get("tts_text") or ans)
            review_pairs.append(
                {
                    "id": idx,
                    "subject": subj,
                    "prompt": prompt_text,
                    "answer": ans,
                    "emoji": emoji or "📖",
                    "tts_text": tts_text,
                    "tts_lang": "zh",
                }
            )

    return {
        "mode": mode,
        "total": len(tasks),
        "tasks": tasks,
        "stage_summary": stage_summary,
        "review_pairs": review_pairs,
    }


async def complete_daily_checkin(
    user_id: int,
    mode: str,
    completed_count: int,
    target_count: int,
    subject_correct: Dict[str, int] | None = None,
) -> Dict[str, Any]:
    """Mark today's check-in complete, award +3 stars, unlock badges, and advance main-line stages if in progress mode."""
    today_str = date.today().isoformat()
    now = now_iso()
    bonus_stars = 3

    conn = await get_db()
    try:
        existing = await (
            await conn.execute(
                "SELECT * FROM daily_checkins WHERE user_id = ? AND checkin_date = ?",
                (user_id, today_str),
            )
        ).fetchone()
        already_done = bool(existing and existing["is_completed"])

        if existing:
            await conn.execute(
                """
                UPDATE daily_checkins
                SET mode = ?, completed_count = ?, target_count = ?, is_completed = 1,
                    stars_earned = CASE WHEN is_completed = 1 THEN stars_earned ELSE ? END
                WHERE id = ?
                """,
                (mode, completed_count, target_count, bonus_stars, existing["id"]),
            )
        else:
            await conn.execute(
                """
                INSERT INTO daily_checkins
                (user_id, checkin_date, mode, completed_count, target_count, is_completed, is_freeze, stars_earned, created_at)
                VALUES (?, ?, ?, ?, ?, 1, 0, ?, ?)
                """,
                (user_id, today_str, mode, completed_count, target_count, bonus_stars, now),
            )

        if not already_done:
            await conn.execute("UPDATE users SET stars = stars + ? WHERE id = ?", (bonus_stars, user_id))
        await conn.commit()

        # Check & unlock streak / total milestone badges
        status = await get_checkin_status(user_id)
        streak = status["streak"]
        total_days = status["total_days"]
        newly_unlocked = await _sync_badges(conn, user_id, streak, total_days, now)

        # Award makeup cards on first completion today (7-day streak or 3x high score >= 8/9)
        earned_makeup_cards = 0
        if not already_done:
            u_info = await (
                await conn.execute(
                    "SELECT makeup_cards, high_score_count FROM users WHERE id = ?",
                    (user_id,),
                )
            ).fetchone()
            cur_cards = int(u_info["makeup_cards"]) if u_info else 0
            hs_count = int(u_info["high_score_count"]) if u_info else 0

            total_correct = sum(int(v or 0) for v in (subject_correct or {}).values())
            if total_correct >= HIGH_SCORE_THRESHOLD:
                hs_count += 1
                if hs_count >= HIGH_SCORE_TARGET:
                    hs_count -= HIGH_SCORE_TARGET
                    if cur_cards < MAX_MAKEUP_CARDS:
                        cur_cards += 1
                        earned_makeup_cards += 1

            if streak > 0 and streak % 7 == 0 and cur_cards < MAX_MAKEUP_CARDS:
                cur_cards += 1
                earned_makeup_cards += 1

            await conn.execute(
                "UPDATE users SET makeup_cards = ?, high_score_count = ? WHERE id = ?",
                (cur_cards, hs_count, user_id),
            )

        await conn.commit()

        user_row = await (await conn.execute("SELECT stars FROM users WHERE id = ?", (user_id,))).fetchone()
        final_status = await get_checkin_status(user_id)
    finally:
        await conn.close()

    stage_advances: List[Dict[str, Any]] = []
    if mode == "progress" and subject_correct:
        for subj in ("math", "english", "chinese"):
            delta = int(subject_correct.get(subj, 0) or 0)
            if delta > 0:
                adv = await advance_stage_from_checkin(user_id, subj, delta)
                if adv:
                    stage_advances.append(adv)
        conn2 = await get_db()
        try:
            u2 = await (await conn2.execute("SELECT stars FROM users WHERE id = ?", (user_id,))).fetchone()
            if u2:
                user_row = u2
        finally:
            await conn2.close()

    return {
        "already_done": already_done,
        "bonus_stars": 0 if already_done else bonus_stars,
        "earned_makeup_cards": earned_makeup_cards,
        "stars": user_row["stars"] if user_row else 0,
        "newly_unlocked": newly_unlocked,
        "stage_advances": stage_advances,
        "status": final_status,
    }


async def makeup_checkin(user_id: int, target_date_str: str) -> Dict[str, Any]:
    """Use 1 makeup card to retroactively check in for a missed date in current or previous month."""
    today = date.today()
    prev_first = _prev_month_first(today)
    try:
        target_dt = date.fromisoformat(target_date_str)
    except ValueError as exc:
        raise ValueError("日期格式不正确") from exc

    if target_dt >= today:
        raise ValueError("只能补签今天之前的漏卡日期")
    if target_dt < prev_first:
        raise ValueError("仅支持补签上个月及本月内的日期")

    now = now_iso()
    conn = await get_db()
    try:
        u_row = await (await conn.execute("SELECT makeup_cards FROM users WHERE id = ?", (user_id,))).fetchone()
        cards = int(u_row["makeup_cards"]) if u_row else 0
        if cards < 1:
            raise ValueError("补卡券不足，可通过连续打卡、高分打卡或星星兑换获得")

        existing = await (
            await conn.execute(
                "SELECT id, is_completed, is_freeze FROM daily_checkins WHERE user_id = ? AND checkin_date = ?",
                (user_id, target_date_str),
            )
        ).fetchone()
        if existing and (existing["is_completed"] or existing["is_freeze"]):
            raise ValueError("该日期已经打卡或补签过了")

        if existing:
            await conn.execute(
                "UPDATE daily_checkins SET mode = 'makeup', is_freeze = 1 WHERE id = ?",
                (existing["id"],),
            )
        else:
            await conn.execute(
                """
                INSERT INTO daily_checkins
                (user_id, checkin_date, mode, completed_count, target_count, is_completed, is_freeze, stars_earned, created_at)
                VALUES (?, ?, 'makeup', 0, 9, 0, 1, 0, ?)
                """,
                (user_id, target_date_str, now),
            )

        await conn.execute("UPDATE users SET makeup_cards = makeup_cards - 1 WHERE id = ?", (user_id,))
        await conn.commit()

        # Recalculate streak & badges
        rows = await (
            await conn.execute(
                "SELECT checkin_date, is_completed, is_freeze FROM daily_checkins WHERE user_id = ?",
                (user_id,),
            )
        ).fetchall()
        done_dates = {r["checkin_date"] for r in rows if r["is_completed"] or r["is_freeze"]}
        new_streak = _compute_streak(done_dates, today)
        newly_unlocked = await _sync_badges(conn, user_id, new_streak, len(done_dates), now)
        await conn.commit()
    finally:
        await conn.close()

    return {
        "target_date": target_date_str,
        "newly_unlocked": newly_unlocked,
        "status": await get_checkin_status(user_id),
    }


async def exchange_makeup_card(user_id: int) -> Dict[str, Any]:
    """Exchange 15 stars for 1 makeup card (max once per week, capped at MAX_MAKEUP_CARDS)."""
    today = date.today()
    week_key = _iso_week_key(today)
    conn = await get_db()
    try:
        u_row = await (
            await conn.execute(
                "SELECT stars, makeup_cards, last_card_exchange_week FROM users WHERE id = ?",
                (user_id,),
            )
        ).fetchone()
        if not u_row:
            raise ValueError("用户不存在")
        stars = int(u_row["stars"])
        cards = int(u_row["makeup_cards"])
        last_week = u_row["last_card_exchange_week"]

        if last_week == week_key:
            raise ValueError("本周已经兑换过补卡券啦")
        if cards >= MAX_MAKEUP_CARDS:
            raise ValueError(f"补卡券已达上限（最多持有 {MAX_MAKEUP_CARDS} 张）")
        if stars < EXCHANGE_CARD_STARS:
            raise ValueError(f"星星不足 {EXCHANGE_CARD_STARS} 颗")

        new_stars = stars - EXCHANGE_CARD_STARS
        await conn.execute(
            "UPDATE users SET stars = ?, makeup_cards = makeup_cards + 1, last_card_exchange_week = ? WHERE id = ?",
            (new_stars, week_key, user_id),
        )
        await conn.commit()
    finally:
        await conn.close()

    return {
        "stars": new_stars,
        "status": await get_checkin_status(user_id),
    }


async def get_checkin_month_days(user_id: int, month_prefix: str) -> Dict[str, Any]:
    """Return completed/makeup check-in days for any requested YYYY-MM month."""
    if len(month_prefix) != 7 or month_prefix[4] != "-":
        raise ValueError("月份格式应为 YYYY-MM")
    try:
        year_i, month_i = int(month_prefix[:4]), int(month_prefix[5:7])
        if not (1 <= month_i <= 12 and 2000 <= year_i <= 2100):
            raise ValueError("月份超出有效范围")
    except ValueError as exc:
        raise ValueError("月份格式应为 YYYY-MM") from exc

    conn = await get_db()
    try:
        rows = await (
            await conn.execute(
                """
                SELECT checkin_date, is_freeze, mode
                FROM daily_checkins
                WHERE user_id = ? AND checkin_date LIKE ? AND (is_completed = 1 OR is_freeze = 1)
                ORDER BY checkin_date ASC
                """,
                (user_id, f"{month_prefix}-%"),
            )
        ).fetchall()
        days = [
            {"date": r["checkin_date"], "is_freeze": bool(r["is_freeze"]), "mode": r["mode"]}
            for r in rows
        ]
        return {"month": month_prefix, "days": days}
    finally:
        await conn.close()


async def use_streak_freeze(user_id: int) -> Dict[str, Any]:
    yesterday_str = (date.today() - timedelta(days=1)).isoformat()
    res = await makeup_checkin(user_id, yesterday_str)
    return res["status"]


async def award_checkin_review_bonus(user_id: int) -> Dict[str, Any]:
    """Award +2 bonus stars once per day after completing the post-checkin review mini-game."""
    today_str = date.today().isoformat()
    bonus = 2
    conn = await get_db()
    try:
        rec = await (
            await conn.execute(
                "SELECT id, stars_earned, is_completed FROM daily_checkins WHERE user_id = ? AND checkin_date = ?",
                (user_id, today_str),
            )
        ).fetchone()
        awarded = False
        if rec and rec["is_completed"] and rec["stars_earned"] < 5:
            await conn.execute(
                "UPDATE daily_checkins SET stars_earned = stars_earned + ? WHERE id = ?",
                (bonus, rec["id"]),
            )
            await conn.execute("UPDATE users SET stars = stars + ? WHERE id = ?", (bonus, user_id))
            await conn.commit()
            awarded = True

        user_row = await (await conn.execute("SELECT stars FROM users WHERE id = ?", (user_id,))).fetchone()
        return {
            "awarded": awarded,
            "bonus_stars": bonus if awarded else 0,
            "stars": user_row["stars"] if user_row else 0,
        }
    finally:
        await conn.close()
