import json
import random
from typing import Any, Dict, List
from fastapi import HTTPException

from db.database import get_db, now_iso
from subjects.base import subject_registry
import subjects.math_engine  # noqa: F401
import subjects.chinese_engine  # noqa: F401

LEVEL_ORDER = ["K1", "K2", "K3", "G1", "G2", "G3"]
MIN_PRACTICE_COUNT = 20
RECENT_WINDOW = 25
MIN_PRACTICE_ACCURACY = 0.90
EXAM_TOTAL = 10
EXAM_PASS_SCORE = 9

LEGACY_MAP = {
    "K0": "K1",
    "Pre-A1-0": "K2",
    "Pre-A1-1": "K3",
}


def normalize_level(level_code: str) -> str:
    return LEGACY_MAP.get(level_code, level_code)


async def get_subject_assessment(
    user_id: int, subject: str, raw_current_level: str
) -> Dict[str, Any]:
    current_level = normalize_level(raw_current_level)
    if current_level not in LEVEL_ORDER:
        current_level = "K1"

    conn = await get_db()
    try:
        # Total counts per level
        c_tot = await conn.execute(
            """
            SELECT level_code, COUNT(*) as total, SUM(is_correct) as correct
            FROM practice_records
            WHERE user_id = ? AND subject = ?
            GROUP BY level_code
            """,
            (user_id, subject),
        )
        totals: Dict[str, Dict[str, int]] = {}
        for r in await c_tot.fetchall():
            lvl = normalize_level(r["level_code"])
            entry = totals.setdefault(lvl, {"total": 0, "correct": 0})
            entry["total"] += r["total"]
            entry["correct"] += r["correct"] or 0

        # Exam records per level (normalize legacy /10 scores to 100-point scale)
        c_exam = await conn.execute(
            """
            SELECT level_code,
                   MAX(CASE WHEN total = 10 THEN score * 10 ELSE score END) as best_score,
                   MAX(passed) as has_passed
            FROM exam_records
            WHERE user_id = ? AND subject = ?
            GROUP BY level_code
            """,
            (user_id, subject),
        )
        exams: Dict[str, Dict[str, int]] = {}
        for r in await c_exam.fetchall():
            exams[r["level_code"]] = {
                "best_score": r["best_score"] or 0,
                "has_passed": r["has_passed"] or 0,
            }

        levels_detail: List[Dict[str, Any]] = []
        for lvl in LEVEL_ORDER:
            # Recent window of up to RECENT_WINDOW items for this specific level
            c_rec = await conn.execute(
                """
                SELECT is_correct FROM practice_records
                WHERE user_id = ? AND subject = ? AND level_code = ?
                ORDER BY id DESC LIMIT ?
                """,
                (user_id, subject, lvl, RECENT_WINDOW),
            )
            recent_rows = await c_rec.fetchall()
            recent_count = len(recent_rows)
            recent_correct = sum(r["is_correct"] for r in recent_rows)
            recent_acc = round(recent_correct / recent_count, 4) if recent_count > 0 else 0.0

            tot_info = totals.get(lvl, {"total": 0, "correct": 0})
            exam_info = exams.get(lvl, {"best_score": 0, "has_passed": 0})

            if exam_info["has_passed"]:
                status = "passed"
            elif tot_info["total"] >= MIN_PRACTICE_COUNT and recent_acc >= MIN_PRACTICE_ACCURACY:
                status = "exam_ready"
            else:
                status = "in_progress"

            levels_detail.append(
                {
                    "level_code": lvl,
                    "total_count": tot_info["total"],
                    "recent_count": recent_count,
                    "recent_accuracy": recent_acc,
                    "best_exam_score": exam_info["best_score"],
                    "status": status,
                }
            )

        current_detail = next((x for x in levels_detail if x["level_code"] == current_level), levels_detail[0])
        cur_idx = LEVEL_ORDER.index(current_level)
        next_level = LEVEL_ORDER[cur_idx + 1] if cur_idx + 1 < len(LEVEL_ORDER) else None

        # Recent exam history
        c_hist = await conn.execute(
            """
            SELECT level_code, target_level, score, total, passed, created_at
            FROM exam_records
            WHERE user_id = ? AND subject = ?
            ORDER BY id DESC LIMIT 10
            """,
            (user_id, subject),
        )
        history = [dict(r) for r in await c_hist.fetchall()]

        return {
            "subject": subject,
            "current_level": current_level,
            "next_level": next_level,
            "current_exam_ready": current_detail["status"] == "exam_ready",
            "min_practice_count": MIN_PRACTICE_COUNT,
            "min_practice_accuracy": MIN_PRACTICE_ACCURACY,
            "exam_total": 100,
            "exam_pass_score": 90,
            "levels": levels_detail,
            "recent_exams": history,
        }
    finally:
        await conn.close()


async def generate_exam_questions(subject: str, level_code: str) -> Dict[str, Any]:
    lvl = normalize_level(level_code)
    if lvl not in LEVEL_ORDER:
        raise HTTPException(status_code=400, detail=f"Unsupported exam level: {level_code}")

    if subject == "math":
        engine = subject_registry.get("math")
        if not engine:
            raise HTTPException(status_code=500, detail="Math engine missing")
        questions = engine.generate_questions(level_code=lvl, count=EXAM_TOTAL)
        return {
            "subject": "math",
            "level_code": lvl,
            "total": EXAM_TOTAL,
            "pass_score": 90,
            "questions": questions,
        }

    if subject == "english":
        conn = await get_db()
        try:
            c = await conn.execute(
                "SELECT * FROM english_words WHERE level_code = ? ORDER BY RANDOM()",
                (lvl,),
            )
            pool = [dict(r) for r in await c.fetchall()]
            if len(pool) < 4:
                c_all = await conn.execute("SELECT * FROM english_words ORDER BY RANDOM()")
                pool = [dict(r) for r in await c_all.fetchall()]

            c_sc = await conn.execute(
                "SELECT * FROM english_scenarios WHERE level_code = ? ORDER BY RANDOM()",
                (lvl,),
            )
            sc_rows = [dict(r) for r in await c_sc.fetchall()]
            dialogue_turns: List[Dict[str, Any]] = []
            for sc in sc_rows:
                turns = json.loads(sc["turns_json"])
                for t in turns:
                    dialogue_turns.append(t)
            random.shuffle(dialogue_turns)

            def _make_spell_distractors(word: str) -> List[str]:
                w = word.lower()
                candidates = set()
                if len(w) >= 3:
                    # Swap two adjacent middle letters
                    for idx in range(len(w) - 1):
                        swapped = w[:idx] + w[idx + 1] + w[idx] + w[idx + 2 :]
                        if swapped != w:
                            candidates.add(swapped)
                    # Replace a vowel
                    vowels = "aeiou"
                    for idx, ch in enumerate(w):
                        if ch in vowels:
                            for v in vowels:
                                if v != ch:
                                    candidates.add(w[:idx] + v + w[idx + 1 :])
                    # Drop a middle letter
                    candidates.add(w[:-1])
                    candidates.add(w[0] + w[2:])
                res = [c for c in candidates if c != w and len(c) >= 2]
                random.shuffle(res)
                while len(res) < 3:
                    res.append(w + random.choice(["e", "s", "y", "a"]))
                return res[:3]

            # K1-K2: 7 listen_pick + 3 dialogue_turn
            # K3-G2: 5 listen_pick + 3 dialogue_turn + 2 spell_choice
            num_dialogue = min(3, len(dialogue_turns))
            num_spell = 2 if lvl in ("K3", "G1", "G2") else 0
            num_listen = EXAM_TOTAL - num_dialogue - num_spell

            questions = []
            for i in range(num_listen):
                target = pool[i % len(pool)]
                others = [w for w in pool if w["id"] != target["id"]]
                distractors = random.sample(others, min(3, len(others)))
                opts = [target] + distractors
                random.shuffle(opts)
                questions.append(
                    {
                        "level_code": lvl,
                        "mode": "listen_pick",
                        "prompt": target["word"],
                        "answer": target["word"],
                        "emoji": target["emoji"],
                        "options": [{"word": o["word"], "emoji": o["emoji"]} for o in opts],
                    }
                )

            for i in range(num_dialogue):
                t = dialogue_turns[i]
                correct_opt = next((o for o in t["options"] if o.get("is_correct")), t["options"][0])
                opts = list(t["options"])
                random.shuffle(opts)
                questions.append(
                    {
                        "level_code": lvl,
                        "mode": "dialogue_turn",
                        "prompt": t["prompt"],
                        "prompt_zh": t.get("prompt_zh", ""),
                        "answer": correct_opt["text"],
                        "options": [{"word": o["text"], "emoji": o.get("emoji", "💬")} for o in opts],
                    }
                )

            spell_pool = [w for w in pool if w["word"].isalpha() and 3 <= len(w["word"]) <= 7] or pool
            for i in range(num_spell):
                target = spell_pool[i % len(spell_pool)]
                bad = _make_spell_distractors(target["word"])
                opts = [{"word": target["word"], "emoji": ""}] + [{"word": b, "emoji": ""} for b in bad]
                random.shuffle(opts)
                questions.append(
                    {
                        "level_code": lvl,
                        "mode": "spell_choice",
                        "prompt": target["word"],
                        "prompt_zh": target["meaning_zh"],
                        "emoji": target["emoji"],
                        "answer": target["word"],
                        "options": opts,
                    }
                )

            return {
                "subject": "english",
                "level_code": lvl,
                "total": len(questions),
                "pass_score": 90,
                "questions": questions,
            }
        finally:
            await conn.close()

    if subject == "chinese":
        engine = subject_registry.get("chinese")
        questions = engine.generate_questions(level_code=lvl, count=EXAM_TOTAL, mode="mixed")
        return {
            "subject": "chinese",
            "level_code": lvl,
            "total": EXAM_TOTAL,
            "pass_score": 90,
            "questions": questions,
        }

    raise HTTPException(status_code=400, detail=f"Unsupported exam subject: {subject}")


async def submit_exam_result(
    user_id: int, subject: str, raw_level_code: str, score: int, total: int
) -> Dict[str, Any]:
    lvl = normalize_level(raw_level_code)
    if lvl not in LEVEL_ORDER or subject not in ("math", "english", "chinese"):
        raise HTTPException(status_code=400, detail="Invalid exam subject or level")

    passed = 1 if score >= EXAM_PASS_SCORE and total >= EXAM_TOTAL else 0
    points = round((score / total) * 100) if total > 0 else 0

    conn = await get_db()
    try:
        row = await (
            await conn.execute("SELECT stars, subject_levels FROM users WHERE id = ?", (user_id,))
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="User not found")

        levels = json.loads(row["subject_levels"])
        current_lvl = normalize_level(levels.get(subject, "K1"))
        cur_idx = LEVEL_ORDER.index(current_lvl) if current_lvl in LEVEL_ORDER else 0
        exam_idx = LEVEL_ORDER.index(lvl)

        # If passing current level -> advance to next level; if skip-level exam -> jump to exam level!
        if passed:
            if exam_idx == cur_idx and exam_idx + 1 < len(LEVEL_ORDER):
                target_level = LEVEL_ORDER[exam_idx + 1]
            elif exam_idx > cur_idx:
                target_level = lvl
            else:
                target_level = current_lvl
        else:
            target_level = current_lvl

        await conn.execute(
            """
            INSERT INTO exam_records (user_id, subject, level_code, target_level, score, total, passed, created_at)
            VALUES (?, ?, ?, ?, ?, 100, ?, ?)
            """,
            (user_id, subject, lvl, target_level, points, passed, now_iso()),
        )

        stars = row["stars"]
        if passed:
            stars += 5
            levels[subject] = target_level
            await conn.execute(
                "UPDATE users SET stars = ?, subject_levels = ?, updated_at = ? WHERE id = ?",
                (stars, json.dumps(levels, ensure_ascii=False), now_iso(), user_id),
            )

        await conn.commit()
        return {
            "passed": bool(passed),
            "score": points,
            "total": 100,
            "new_level": target_level,
            "stars": stars,
            "subject_levels": levels,
        }
    finally:
        await conn.close()
