import json
import math
import random
from typing import Any, Dict, List, Optional

from db.database import get_db, now_iso
from subjects.base import subject_registry
import subjects.math_engine  # noqa: F401
import subjects.chinese_engine  # noqa: F401

LEVELS = ["K1", "K2", "K3", "G1", "G2", "G3"]

LEVEL_LABELS = {
    "K1": "K1 · 小班启蒙",
    "K2": "K2 · 中班启蒙",
    "K3": "K3 · 大班衔接",
    "G1": "G1 · 一年级",
    "G2": "G2 · 二年级",
    "G3": "G3 · 三年级",
}

GLOBAL_STAR_BONUS = {0: 0, 1: 2, 2: 4, 3: 6}


_STEP_WORDS = {
    1: "基础",
    2: "巩固",
    3: "挑战",
    4: "提升",
}


def _expand_unit(
    level_code: str,
    unit_title: str,
    specs: List[Dict[str, Any]],
) -> Dict[str, Any]:
    stages: List[Dict[str, Any]] = []
    for sp in specs:
        reps = int(sp.get("reps", 1))
        for r in range(1, reps + 1):
            step_word = _STEP_WORDS.get(r, "提升") if reps > 1 else "闯关"
            stages.append(
                {
                    "mode": sp["mode"],
                    "title": sp["title"],
                    "topic_title": sp["title"],
                    "topic_desc": sp["desc"],
                    "step_label": step_word,
                    "desc": sp["desc"],
                    "emoji": sp["emoji"],
                    "is_unit_exam": False,
                }
            )
    stages.append(
        {
            "mode": "__unit_exam__",
            "title": "单元综合测评",
            "topic_title": "单元综合测评",
            "topic_desc": "随机混测本单元知识点 · 80%过关奖 +10⭐",
            "step_label": "测评",
            "desc": "随机混测本单元知识点 · 80%过关奖 +10⭐",
            "emoji": "🏆",
            "is_unit_exam": True,
        }
    )
    return {"level_code": level_code, "unit_title": unit_title, "stages": stages}


MATH_UNITS: List[Dict[str, Any]] = [
    _expand_unit("K1", "1-5 点数与喂食", [
        {"mode": "count_match", "title": "1-5 点数启蒙", "desc": "点一点数出数量", "emoji": "🔢", "reps": 3},
        {"mode": "feed_animal", "title": "1-5 按数喂食", "desc": "按数字喂小动物", "emoji": "🍓", "reps": 3},
    ]),
    _expand_unit("K1", "大小比较与加减启蒙", [
        {"mode": "thinking_ch09", "title": "数量比大小", "desc": "认识 > < = 比较多少", "emoji": "⚖️", "reps": 2},
        {"mode": "thinking_ch13", "title": "操作中的加法", "desc": "借助实物理解合起来", "emoji": "➕", "reps": 2},
        {"mode": "thinking_ch16", "title": "操作中的减法", "desc": "拿走一部分理解减法", "emoji": "➖", "reps": 2},
    ]),
    _expand_unit("K2", "1-10 计数与配对", [
        {"mode": "count_match", "title": "1-10 点数进阶", "desc": "点一点数出 10 以内数量", "emoji": "🔢", "reps": 2},
        {"mode": "feed_animal", "title": "1-8 按数喂食", "desc": "按数字喂小动物", "emoji": "🍓", "reps": 2},
        {"mode": "one_to_one", "title": "一一配对消除", "desc": "左右点击配对虚线消除", "emoji": "🔗", "reps": 2},
    ]),
    _expand_unit("K2", "图形规律与分类", [
        {"mode": "thinking_ch02", "title": "图形规律启蒙", "desc": "找出下一个图形规律", "emoji": "🔷", "reps": 2},
        {"mode": "thinking_ch04", "title": "分类与配对", "desc": "按特征分类整理", "emoji": "🧺", "reps": 2},
    ]),
    _expand_unit("K3", "10以内加减法", [
        {"mode": "compare_count", "title": "比一比多少", "desc": "直接点击较多或较少的一堆", "emoji": "⚖️", "reps": 2},
        {"mode": "add_10", "title": "10以内加法", "desc": "带苹果图形计数辅助", "emoji": "🍎", "reps": 3},
        {"mode": "sub_10", "title": "10以内减法", "desc": "带图形划掉计数辅助", "emoji": "🍏", "reps": 3},
    ]),
    _expand_unit("K3", "规律、平均分与方位", [
        {"mode": "number_pattern", "title": "找规律填数", "desc": "发现每次加 1 或加 2", "emoji": "🔢", "reps": 3},
        {"mode": "div_share", "title": "平均分启蒙", "desc": "把实物平均分给小朋友", "emoji": "🍓", "reps": 2},
        {"mode": "thinking_ch07", "title": "迷宫与方位", "desc": "空间路径规划挑战", "emoji": "🧭", "reps": 2},
    ]),
    _expand_unit("G1", "20以内进位加与凑十法", [
        {"mode": "add_20", "title": "20以内加法", "desc": "进位与不进位加法", "emoji": "➕", "reps": 3},
        {"mode": "make_ten", "title": "凑十法专练", "desc": "看大数分小数先凑 10", "emoji": "🔟", "reps": 3},
    ]),
    _expand_unit("G1", "20以内退位减与破十法", [
        {"mode": "sub_20", "title": "20以内减法", "desc": "退位与不退位减法", "emoji": "➖", "reps": 3},
        {"mode": "break_ten", "title": "破十平十法", "desc": "拆数先减 10 再合起来", "emoji": "✂️", "reps": 3},
        {"mode": "add_tens", "title": "整十数加减", "desc": "100以内整十数口算", "emoji": "🔟", "reps": 2},
    ]),
    _expand_unit("G1", "加减混合、比大小与数列", [
        {"mode": "arith_fill", "title": "加减填空", "desc": "逆向填写缺少的数", "emoji": "🧩", "reps": 3},
        {"mode": "arith_chain", "title": "连加连减混合", "desc": "20以内三步连算", "emoji": "🔗", "reps": 3},
        {"mode": "arith_compare", "title": "算式比大小", "desc": "算一算再选 > < =", "emoji": "⚖️", "reps": 2},
        {"mode": "number_pattern", "title": "进阶找规律", "desc": "2/3/5/10 跳数推理", "emoji": "📈", "reps": 2},
    ]),
    _expand_unit("G2", "百以内加减法", [
        {"mode": "add_100", "title": "百以内加法", "desc": "两位数进退位加法", "emoji": "💯", "reps": 3},
        {"mode": "sub_100", "title": "百以内减法", "desc": "两位数退位与不退位减法", "emoji": "📉", "reps": 3},
        {"mode": "arith_mix_100", "title": "百以内混合", "desc": "两位数两步综合口算", "emoji": "🚀", "reps": 2},
    ]),
    _expand_unit("G2", "九九乘法与乘加", [
        {"mode": "mult_random", "title": "乘法乱序抽测", "desc": "九九乘法表随机抽测", "emoji": "✖️", "reps": 3},
        {"mode": "mult_formula", "title": "乘法口诀填空", "desc": "逆向填写缺少的乘数", "emoji": "🧩", "reps": 3},
        {"mode": "mult_mix", "title": "乘加启蒙", "desc": "先算乘法再算加法", "emoji": "⚡", "reps": 2},
    ]),
    _expand_unit("G2", "表内除法与余数", [
        {"mode": "div_table", "title": "表内除法", "desc": "九九乘法逆运算", "emoji": "➗", "reps": 3},
        {"mode": "div_fill", "title": "除法填空", "desc": "求被除数或除数", "emoji": "🎯", "reps": 2},
        {"mode": "div_remainder", "title": "有余数除法", "desc": "余数要比除数小", "emoji": "🌟", "reps": 3},
    ]),
    _expand_unit("G3", "千以内加减与两位数乘法", [
        {"mode": "add_1000", "title": "千以内加法", "desc": "三位数进位竖式加法", "emoji": "🧮", "reps": 3},
        {"mode": "sub_1000", "title": "千以内减法", "desc": "三位数连续退位减法", "emoji": "📐", "reps": 3},
        {"mode": "mult_2digit", "title": "两位数乘两位数", "desc": "配合草稿纸列竖式演算", "emoji": "✖️", "reps": 3},
    ]),
    _expand_unit("G3", "多位数除法·括号与分数", [
        {"mode": "div_multi", "title": "多位数除以一位数", "desc": "两/三位数除一位数", "emoji": "➗", "reps": 3},
        {"mode": "arith_bracket", "title": "带括号混合运算", "desc": "先算括号内再算乘除", "emoji": "🧠", "reps": 2},
        {"mode": "frac_compare", "title": "分数比大小", "desc": "同分母与同分子分数比较", "emoji": "🍕", "reps": 2},
    ]),
    _expand_unit("G3", "小数·周长面积与精确时钟", [
        {"mode": "decimal_1d", "title": "一位小数加减", "desc": "对齐小数点进退位", "emoji": "🔹", "reps": 2},
        {"mode": "rect_measure", "title": "周长与面积", "desc": "长方形与正方形计算", "emoji": "📐", "reps": 2},
        {"mode": "clock_read", "title": "非整点精确时钟", "desc": "1 分钟小格刻度认读", "emoji": "🕒", "reps": 2},
        {"mode": "unit_time", "title": "时间与单位换算", "desc": "经过时间·千米/吨", "emoji": "⏱️", "reps": 2},
    ]),
]

CHINESE_UNITS: List[Dict[str, Any]] = [
    _expand_unit("K1", "单韵母与四声调", [
        {"mode": "pinyin_final", "title": "单韵母认读", "desc": "a o e i u ü 听音选拼音", "emoji": "🔤", "reps": 2},
        {"mode": "pinyin_tone", "title": "四声调小滑梯", "desc": "一声平二声扬三声拐弯四声降", "emoji": "🎢", "reps": 2},
    ]),
    _expand_unit("K1", "象形字与启蒙古诗", [
        {"mode": "hanzi_pick", "title": "象形基础字", "desc": "日 月 水 火 山 石 木 花", "emoji": "☀️", "reps": 2},
        {"mode": "poetry_fill", "title": "启蒙挖空背诗", "desc": "补全诗句中的空缺字", "emoji": "🏮", "reps": 2},
    ]),
    _expand_unit("K2", "23声母与声调巩固", [
        {"mode": "pinyin_initial", "title": "23声母闯关", "desc": "b p m f d t n l 声母辨析", "emoji": "🗣️", "reps": 3},
        {"mode": "pinyin_tone", "title": "声调巩固挑战", "desc": "准确分辨四声调变化", "emoji": "🎢", "reps": 2},
    ]),
    _expand_unit("K2", "自然识字与诗词接龙", [
        {"mode": "hanzi_pick", "title": "自然与动物字", "desc": "草 树 鸟 鱼 虫 马 牛 羊", "emoji": "🐦", "reps": 2},
        {"mode": "poetry_next", "title": "上下句接龙", "desc": "根据上句选出正确的下句", "emoji": "🔗", "reps": 2},
    ]),
    _expand_unit("K3", "复韵母与天气识字", [
        {"mode": "pinyin_final", "title": "复·鼻韵母", "desc": "ai ei ui ao ou iu 等认读", "emoji": "🎶", "reps": 3},
        {"mode": "hanzi_pick", "title": "天气身体字", "desc": "云 雨 风 雪 星 手 足 目", "emoji": "☁️", "reps": 2},
    ]),
    _expand_unit("K3", "大班古诗背诵挑战", [
        {"mode": "poetry_next", "title": "诗句接龙", "desc": "上下句连贯背诵", "emoji": "🔗", "reps": 2},
        {"mode": "poetry_fill", "title": "古诗填空", "desc": "带字顶注音辅助背诵", "emoji": "✍️", "reps": 2},
    ]),
    _expand_unit("G1", "音节拼读与四季识字", [
        {"mode": "pinyin_blend", "title": "拼读音节", "desc": "看图听音拼出正确音节", "emoji": "🧩", "reps": 3},
        {"mode": "hanzi_pick", "title": "四季学习字", "desc": "春 夏 秋 冬 书 笔", "emoji": "🌸", "reps": 2},
    ]),
    _expand_unit("G1", "一年级必背古诗", [
        {"mode": "poetry_next", "title": "一年级接龙", "desc": "统编版一年级必背古诗", "emoji": "📜", "reps": 2},
        {"mode": "poetry_fill", "title": "一年级填空", "desc": "重点名句字词精准填空", "emoji": "✍️", "reps": 2},
    ]),
    _expand_unit("G2", "二年级识字与诗词接龙", [
        {"mode": "hanzi_pick", "title": "识字巩固", "desc": "高频字词音形义辨析", "emoji": "📖", "reps": 2},
        {"mode": "poetry_next", "title": "二年级接龙", "desc": "统编版二年级必背古诗", "emoji": "📜", "reps": 2},
    ]),
    _expand_unit("G2", "二年级古诗名句综合", [
        {"mode": "poetry_fill", "title": "二年级填空", "desc": "古诗名句字词巩固", "emoji": "✍️", "reps": 3},
    ]),
    _expand_unit("G3", "三年级识字与成语填空", [
        {"mode": "hanzi_pick", "title": "三年级识字", "desc": "进阶高频汉字音形义", "emoji": "📚", "reps": 2},
        {"mode": "idiom_fill", "title": "常用成语填空", "desc": "寓言与高频成语补全", "emoji": "🏮", "reps": 3},
    ]),
    _expand_unit("G3", "古诗接龙与反义词", [
        {"mode": "antonym_match", "title": "反义词辨析", "desc": "精准匹配反义词对", "emoji": "⚖️", "reps": 2},
        {"mode": "poetry_next", "title": "三年级接龙", "desc": "古诗名句连贯背诵", "emoji": "📜", "reps": 3},
    ]),
]


def compute_stage_stars(score: int, total: int, is_unit_exam: bool = False) -> int:
    """Compute stage star rating (0-3): 60%/80%/100% for normal stages, 80%/90%/100% for unit exams."""
    if total <= 0:
        return 0
    ratio = score / total
    if is_unit_exam:
        if ratio >= 1.0:
            return 3
        if ratio >= 0.9:
            return 2
        if ratio >= 0.8:
            return 1
        return 0
    if ratio >= 1.0:
        return 3
    if ratio >= 0.8:
        return 2
    if ratio >= 0.6:
        return 1
    return 0


async def _build_english_units(conn) -> List[Dict[str, Any]]:
    units: List[Dict[str, Any]] = []
    for lvl in LEVELS:
        rows = await (
            await conn.execute(
                "SELECT id, word FROM english_words WHERE level_code = ? ORDER BY LENGTH(word) ASC, id ASC",
                (lvl,),
            )
        ).fetchall()
        total_words = len(rows)
        num_chunks = max(2, math.ceil(total_words / 10)) if total_words > 0 else 2
        # Split into 1 or 2 units per level (at most 5 practice stages per unit)
        unit_size = 4
        for u_start in range(0, num_chunks, unit_size):
            u_end = min(u_start + unit_size, num_chunks)
            u_idx = u_start // unit_size + 1
            st_list: List[Dict[str, Any]] = []
            for i in range(u_start, u_end):
                off = i * 10
                end_w = min(off + 10, total_words)
                st_list.append(
                    {
                        "mode": "listen_pick_slice",
                        "slice_offset": off,
                        "slice_limit": 10,
                        "title": f"核心词汇 {i + 1}",
                        "topic_title": f"核心词汇 {i + 1}",
                        "topic_desc": f"第 {off + 1}~{max(off + 1, end_w)} 词听音巩固",
                        "step_label": "听音",
                        "desc": f"第 {off + 1}~{max(off + 1, end_w)} 词听音巩固",
                        "emoji": "🔊" if i % 2 == 0 else "📘",
                        "is_unit_exam": False,
                    }
                )
            unit_title = f"{lvl} 词汇单元 {u_idx}"
            st_list.append(
                {
                    "mode": "__unit_exam__",
                    "slice_offset": u_start * 10,
                    "slice_limit": (u_end - u_start) * 10,
                    "title": "单元综合测评",
                    "topic_title": "单元综合测评",
                    "topic_desc": "随机混测本单元词汇 · 80%过关奖 +10⭐",
                    "step_label": "测评",
                    "desc": "随机混测本单元词汇 · 80%过关奖 +10⭐",
                    "emoji": "🏆",
                    "is_unit_exam": True,
                }
            )
            units.append({"level_code": lvl, "unit_title": unit_title, "stages": st_list})
    return units


async def _get_all_units(conn, subject: str) -> List[Dict[str, Any]]:
    if subject == "math":
        raw_units = MATH_UNITS
    elif subject == "chinese":
        raw_units = CHINESE_UNITS
    else:
        raw_units = await _build_english_units(conn)

    global_order = 1
    out: List[Dict[str, Any]] = []
    for u_idx, u in enumerate(raw_units, start=1):
        u_stages: List[Dict[str, Any]] = []
        for st in u["stages"]:
            u_stages.append(
                {
                    **st,
                    "code": f"s{global_order:03d}",
                    "global_order": global_order,
                    "level_code": u["level_code"],
                    "unit_index": u_idx,
                    "unit_title": u["unit_title"],
                }
            )
            global_order += 1
        out.append(
            {
                "unit_index": u_idx,
                "level_code": u["level_code"],
                "unit_title": u["unit_title"],
                "stages": u_stages,
            }
        )
    return out


async def get_stage_map(user_id: int, subject: str) -> Dict[str, Any]:
    """Return the subject's full 1..N stage map grouped by level and theme unit with unlock/star states."""
    conn = await get_db()
    try:
        rows = await (
            await conn.execute(
                "SELECT * FROM stage_progress WHERE user_id = ? AND subject = ?",
                (user_id, subject),
            )
        ).fetchall()
        progress_map = {(r["level_code"], r["stage_code"]): dict(r) for r in rows}

        all_units = await _get_all_units(conn, subject)
        levels_map: Dict[str, Dict[str, Any]] = {
            lvl: {"level_code": lvl, "label": LEVEL_LABELS[lvl], "cleared_count": 0, "total_count": 0, "units": []}
            for lvl in LEVELS
        }

        prev_cleared = True
        total_cleared = 0
        total_stages = 0
        next_stage: Optional[Dict[str, Any]] = None

        for u in all_units:
            lvl = u["level_code"]
            u_items: List[Dict[str, Any]] = []
            u_cleared = 0

            for st in u["stages"]:
                rec = progress_map.get((lvl, st["code"]))
                stars = rec["stars"] if rec else 0
                best_score = rec["best_score"] if rec else 0
                attempts = rec["attempts"] if rec else 0
                skipped = bool(rec and rec["skipped_by_placement"])
                passed = stars >= 1 or skipped
                unlocked = prev_cleared or passed
                total_stages += 1
                levels_map[lvl]["total_count"] += 1
                if passed:
                    total_cleared += 1
                    u_cleared += 1
                    levels_map[lvl]["cleared_count"] += 1

                item = {
                    "level_code": lvl,
                    "stage_code": st["code"],
                    "order": st["global_order"],
                    "unit_index": u["unit_index"],
                    "unit_title": u["unit_title"],
                    "mode": st.get("mode", ""),
                    "title": st["title"],
                    "topic_title": st.get("topic_title", st["title"]),
                    "topic_desc": st.get("topic_desc", st["desc"]),
                    "step_label": st.get("step_label", "闯关"),
                    "desc": st["desc"],
                    "emoji": st["emoji"],
                    "question_count": 10,
                    "is_unit_exam": st["is_unit_exam"],
                    "stars": stars,
                    "best_score": best_score,
                    "attempts": attempts,
                    "skipped_by_placement": skipped,
                    "passed": passed,
                    "unlocked": unlocked,
                }
                u_items.append(item)

                if next_stage is None and not passed:
                    next_stage = {
                        "level_code": lvl,
                        "stage_code": st["code"],
                        "order": st["global_order"],
                        "unit_index": u["unit_index"],
                        "title": st["title"],
                    }

                prev_cleared = passed

            levels_map[lvl]["units"].append(
                {
                    "unit_index": u["unit_index"],
                    "unit_title": u["unit_title"],
                    "level_code": lvl,
                    "cleared_count": u_cleared,
                    "total_count": len(u_items),
                    "stages": u_items,
                }
            )
    finally:
        await conn.close()

    levels_out = [levels_map[lvl] for lvl in LEVELS]
    if next_stage is None:
        last_unit = levels_out[-1]["units"][-1]
        last_st = last_unit["stages"][-1]
        next_stage = {
            "level_code": last_st["level_code"],
            "stage_code": last_st["stage_code"],
            "order": last_st["order"],
            "unit_index": last_unit["unit_index"],
            "title": last_st["title"],
        }

    return {
        "subject": subject,
        "total_cleared": total_cleared,
        "total_stages": total_stages,
        "next_stage": next_stage,
        "levels": levels_out,
    }


async def get_next_stage_for_subject(user_id: int, subject: str) -> Dict[str, Any]:
    smap = await get_stage_map(user_id, subject)
    return smap["next_stage"]


async def get_stage_questions(subject: str, level_code: str, stage_code: str) -> Dict[str, Any]:
    """Generate 10 questions for a specific stage; unit exams interleave all prior topics in that unit."""
    conn = await get_db()
    try:
        all_units = await _get_all_units(conn, subject)
        target = None
        target_unit = None
        for u in all_units:
            for st in u["stages"]:
                if st["code"] == stage_code:
                    target = st
                    target_unit = u
                    break
            if target:
                break
        if not target or not target_unit:
            target_unit = all_units[0]
            target = target_unit["stages"][0]

        is_unit_exam = bool(target["is_unit_exam"])
        lvl = target["level_code"]

        if subject == "math":
            engine = subject_registry.get("math")
            if is_unit_exam:
                prior_modes = list({st["mode"] for st in target_unit["stages"] if not st["is_unit_exam"]})
                qs: List[Dict[str, Any]] = []
                per_mode = max(2, math.ceil(10 / max(1, len(prior_modes))))
                for m in prior_modes:
                    qs.extend(engine.generate_questions(lvl, count=per_mode, mode=m))
                random.shuffle(qs)
                qs = qs[:10]
            else:
                qs = engine.generate_questions(lvl, count=10, mode=target["mode"] or None)
            return {"subject": subject, "level_code": lvl, "stage": target, "is_unit_exam": is_unit_exam, "questions": qs}

        if subject == "chinese":
            engine = subject_registry.get("chinese")
            if is_unit_exam:
                prior_modes = list({st["mode"] for st in target_unit["stages"] if not st["is_unit_exam"]})
                qs = []
                per_mode = max(3, math.ceil(10 / max(1, len(prior_modes))))
                for m in prior_modes:
                    qs.extend(engine.generate_questions(lvl, count=per_mode, mode=m))
                random.shuffle(qs)
                qs = qs[:10]
            else:
                qs = engine.generate_questions(lvl, count=10, mode=target["mode"] or "mixed")
            return {"subject": subject, "level_code": lvl, "stage": target, "is_unit_exam": is_unit_exam, "questions": qs}

        # English
        all_rows = [
            dict(r)
            for r in await (
                await conn.execute(
                    "SELECT * FROM english_words WHERE level_code = ? ORDER BY LENGTH(word) ASC, id ASC",
                    (lvl,),
                )
            ).fetchall()
        ]
        if len(all_rows) < 4:
            all_rows = [dict(r) for r in await (await conn.execute("SELECT * FROM english_words")).fetchall()]

        off = int(target.get("slice_offset", 0))
        lim = int(target.get("slice_limit", 10))
        pool_slice = all_rows[off : off + lim] or all_rows[:10]
        if is_unit_exam and len(pool_slice) > 10:
            slice_words = random.sample(pool_slice, 10)
        else:
            slice_words = pool_slice[:10]

        return {
            "subject": subject,
            "level_code": lvl,
            "stage": target,
            "is_unit_exam": is_unit_exam,
            "words": slice_words,
            "pool": all_rows,
        }
    finally:
        await conn.close()


async def submit_stage_result(
    user_id: int,
    subject: str,
    level_code: str,
    stage_code: str,
    score: int,
    total: int,
) -> Dict[str, Any]:
    """Record a stage attempt, award incremental global star bonuses (+2/+4/+6), and handle unit exam graduation (+10)."""
    now = now_iso()
    global_bonus_delta = 0
    graduation_bonus = 0

    conn = await get_db()
    try:
        all_units = await _get_all_units(conn, subject)
        target = None
        is_last_of_level = False
        for u in all_units:
            for st in u["stages"]:
                if st["code"] == stage_code:
                    target = st
                    break
            if target:
                break

        is_unit_exam = bool(target and target["is_unit_exam"])
        lvl = target["level_code"] if target else level_code
        lvl_units = [u for u in all_units if u["level_code"] == lvl]
        if lvl_units and target and stage_code == lvl_units[-1]["stages"][-1]["code"]:
            is_last_of_level = True

        earned_stars = compute_stage_stars(score, total, is_unit_exam=is_unit_exam)

        existing = await (
            await conn.execute(
                """
                SELECT * FROM stage_progress
                WHERE user_id = ? AND subject = ? AND level_code = ? AND stage_code = ?
                """,
                (user_id, subject, lvl, stage_code),
            )
        ).fetchone()

        old_stars = existing["stars"] if existing else 0
        if existing:
            new_stars = max(old_stars, earned_stars)
            new_best = max(existing["best_score"], score)
            global_bonus_delta = max(0, GLOBAL_STAR_BONUS.get(new_stars, 0) - GLOBAL_STAR_BONUS.get(old_stars, 0))
            await conn.execute(
                """
                UPDATE stage_progress
                SET stars = ?, best_score = ?, attempts = attempts + 1, updated_at = ?
                WHERE id = ?
                """,
                (new_stars, new_best, now, existing["id"]),
            )
        else:
            new_stars = earned_stars
            global_bonus_delta = GLOBAL_STAR_BONUS.get(new_stars, 0)
            await conn.execute(
                """
                INSERT INTO stage_progress
                (user_id, subject, level_code, stage_code, stars, best_score, attempts, skipped_by_placement, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?)
                """,
                (user_id, subject, lvl, stage_code, new_stars, score, now),
            )

        if is_unit_exam and old_stars == 0 and new_stars >= 1:
            graduation_bonus = 10
            if is_last_of_level and lvl in LEVELS:
                row = await (await conn.execute("SELECT subject_levels FROM users WHERE id = ?", (user_id,))).fetchone()
                levels_dict = json.loads(row["subject_levels"]) if row and row["subject_levels"] else {}
                cur_idx = LEVELS.index(lvl)
                next_lvl = LEVELS[min(cur_idx + 1, len(LEVELS) - 1)]
                user_cur = levels_dict.get(subject, "K1")
                if user_cur not in LEVELS or LEVELS.index(user_cur) < LEVELS.index(next_lvl):
                    levels_dict[subject] = next_lvl
                    await conn.execute(
                        "UPDATE users SET subject_levels = ? WHERE id = ?",
                        (json.dumps(levels_dict, ensure_ascii=False), user_id),
                    )

        total_award = global_bonus_delta + graduation_bonus
        if total_award > 0:
            await conn.execute("UPDATE users SET stars = stars + ? WHERE id = ?", (total_award, user_id))

        await conn.commit()
        user_row = await (await conn.execute("SELECT stars FROM users WHERE id = ?", (user_id,))).fetchone()
        total_user_stars = user_row["stars"] if user_row else 0
    finally:
        await conn.close()

    stage_map = await get_stage_map(user_id, subject)
    return {
        "earned_stars": earned_stars,
        "global_bonus_delta": total_award,
        "graduation_bonus": graduation_bonus,
        "is_unit_exam": is_unit_exam,
        "passed": earned_stars >= 1,
        "stars": total_user_stars,
        "stage_map": stage_map,
    }


async def advance_stage_from_checkin(user_id: int, subject: str, correct_delta: int) -> Optional[Dict[str, Any]]:
    """Accumulate daily check-in correct answers into the subject's next unpassed stage."""
    if correct_delta <= 0:
        return None
    next_st = await get_next_stage_for_subject(user_id, subject)
    lvl = next_st["level_code"]
    st_code = next_st["stage_code"]
    now = now_iso()

    conn = await get_db()
    try:
        all_units = await _get_all_units(conn, subject)
        is_unit_exam = False
        for u in all_units:
            for st in u["stages"]:
                if st["code"] == st_code:
                    is_unit_exam = bool(st["is_unit_exam"])
                    break

        existing = await (
            await conn.execute(
                """
                SELECT * FROM stage_progress
                WHERE user_id = ? AND subject = ? AND level_code = ? AND stage_code = ?
                """,
                (user_id, subject, lvl, st_code),
            )
        ).fetchone()
        old_best = existing["best_score"] if existing else 0
        old_stars = existing["stars"] if existing else 0
        new_best = min(10, old_best + correct_delta)
        new_stars = max(old_stars, compute_stage_stars(new_best, 10, is_unit_exam=is_unit_exam))
        bonus = max(0, GLOBAL_STAR_BONUS.get(new_stars, 0) - GLOBAL_STAR_BONUS.get(old_stars, 0))
        if is_unit_exam and old_stars == 0 and new_stars >= 1:
            bonus += 10

        if existing:
            await conn.execute(
                "UPDATE stage_progress SET stars = ?, best_score = ?, attempts = attempts + 1, updated_at = ? WHERE id = ?",
                (new_stars, new_best, now, existing["id"]),
            )
        else:
            await conn.execute(
                """
                INSERT INTO stage_progress
                (user_id, subject, level_code, stage_code, stars, best_score, attempts, skipped_by_placement, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?)
                """,
                (user_id, subject, lvl, st_code, new_stars, new_best, now),
            )

        if bonus > 0:
            await conn.execute("UPDATE users SET stars = stars + ? WHERE id = ?", (bonus, user_id))
        await conn.commit()

        return {
            "subject": subject,
            "level_code": lvl,
            "stage_code": st_code,
            "title": next_st["title"],
            "score": new_best,
            "passed_now": old_stars == 0 and new_stars >= 1,
            "bonus_stars": bonus,
        }
    finally:
        await conn.close()


async def generate_placement_quiz(subject: str) -> Dict[str, Any]:
    questions: List[Dict[str, Any]] = []

    if subject == "math":
        engine = subject_registry.get("math")

        def _make_count_q(lvl_code: str, low: int, high: int, emoji: str) -> Dict[str, Any]:
            ans = random.randint(low, high)
            pool = [n for n in range(low, high + 1) if n != ans]
            opts = [ans] + random.sample(pool, min(3, len(pool)))
            random.shuffle(opts)
            return {
                "subject": "math",
                "level_code": lvl_code,
                "mode": "placement_count",
                "prompt": f"{emoji * ans} 一共有几个？",
                "answer": ans,
                "options": opts,
            }

        def _make_compare_q(lvl_code: str, low: int, high: int) -> Dict[str, Any]:
            a = random.randint(low, high)
            b = random.randint(low, high)
            ans = ">" if a > b else ("<" if a < b else "=")
            return {
                "subject": "math",
                "level_code": lvl_code,
                "mode": "arith_compare",
                "prompt": f"{a} ( ? ) {b}",
                "answer": ans,
                "options": [">", "<", "="],
            }

        questions.append(_make_count_q("K1", 1, 5, random.choice(["🚗", "🍎", "🐻"])))
        questions.append(_make_compare_q("K1", 1, 5))
        questions.append(_make_count_q("K2", 5, 10, random.choice(["🍓", "⭐", "🐟"])))
        questions.append(_make_compare_q("K2", 4, 10))
        for m in ("add_10", "sub_10"):
            qs = engine.generate_questions("K3", count=1, mode=m)
            for q in qs:
                q["level_code"] = "K3"
                q["subject"] = "math"
                questions.append(q)
        for m in ("add_20", "sub_20"):
            qs = engine.generate_questions("G1", count=1, mode=m)
            for q in qs:
                q["level_code"] = "G1"
                q["subject"] = "math"
                questions.append(q)
        for m in ("add_100", "mult_random"):
            qs = engine.generate_questions("G2", count=1, mode=m)
            for q in qs:
                q["level_code"] = "G2"
                q["subject"] = "math"
                questions.append(q)
    elif subject == "chinese":
        engine = subject_registry.get("chinese")
        for lvl in LEVELS[:5]:
            qs = engine.generate_questions(lvl, count=2, mode="mixed")
            for q in qs:
                q["level_code"] = lvl
                q["subject"] = "chinese"
                questions.append(q)
    elif subject == "english":
        conn = await get_db()
        try:
            all_rows = [dict(r) for r in await (await conn.execute("SELECT * FROM english_words")).fetchall()]
            for lvl in LEVELS[:5]:
                lvl_pool = [w for w in all_rows if w["level_code"] == lvl]
                if len(lvl_pool) < 2:
                    lvl_pool = all_rows
                picked = random.sample(lvl_pool, min(2, len(lvl_pool)))
                for target in picked:
                    others = [w for w in all_rows if w["word"] != target["word"]]
                    distractors = random.sample(others, min(3, len(others)))
                    opts = [target] + distractors
                    random.shuffle(opts)
                    questions.append(
                        {
                            "subject": "english",
                            "level_code": lvl,
                            "mode": "listen_pick",
                            "prompt": target["word"],
                            "prompt_zh": target.get("meaning_zh", ""),
                            "answer": target["word"],
                            "emoji": target.get("emoji", "📘"),
                            "options": [
                                {"word": o["word"], "emoji": o.get("emoji", "📘"), "meaning_zh": o.get("meaning_zh", "")}
                                for o in opts
                            ],
                        }
                    )
        finally:
            await conn.close()

    return {"subject": subject, "total": len(questions), "questions": questions}


async def evaluate_placement_quiz(
    user_id: int,
    subject: str,
    answers: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """Evaluate placement answers consecutively by level; mark prior levels as skipped_by_placement."""
    stats: Dict[str, List[bool]] = {lvl: [] for lvl in LEVELS}
    for ans in answers:
        lvl = ans.get("level_code", "K1")
        if lvl in stats:
            stats[lvl].append(bool(ans.get("is_correct")))

    highest_passed_idx = -1
    for idx, lvl in enumerate(LEVELS):
        res_list = stats[lvl]
        if not res_list:
            break
        acc = sum(1 for x in res_list if x) / len(res_list)
        if acc >= 0.5:
            highest_passed_idx = idx
        else:
            break

    target_idx = min(highest_passed_idx + 1, len(LEVELS) - 1) if highest_passed_idx >= 0 else 0
    assigned_level = LEVELS[target_idx]
    skipped_levels = LEVELS[:target_idx]
    now = now_iso()

    conn = await get_db()
    try:
        all_units = await _get_all_units(conn, subject)
        for u in all_units:
            if u["level_code"] in skipped_levels:
                for st in u["stages"]:
                    await conn.execute(
                        """
                        INSERT INTO stage_progress
                        (user_id, subject, level_code, stage_code, stars, best_score, attempts, skipped_by_placement, updated_at)
                        VALUES (?, ?, ?, ?, 0, 0, 0, 1, ?)
                        ON CONFLICT(user_id, subject, level_code, stage_code)
                        DO UPDATE SET skipped_by_placement = 1, updated_at = excluded.updated_at
                        """,
                        (user_id, subject, u["level_code"], st["code"], now),
                    )

        row = await (await conn.execute("SELECT subject_levels FROM users WHERE id = ?", (user_id,))).fetchone()
        levels_dict = json.loads(row["subject_levels"]) if row and row["subject_levels"] else {}
        levels_dict[subject] = assigned_level
        await conn.execute(
            "UPDATE users SET subject_levels = ? WHERE id = ?",
            (json.dumps(levels_dict, ensure_ascii=False), user_id),
        )
        await conn.commit()
    finally:
        await conn.close()

    stage_map = await get_stage_map(user_id, subject)
    return {
        "subject": subject,
        "assigned_level": assigned_level,
        "skipped_levels": skipped_levels,
        "subject_levels": levels_dict,
        "stage_map": stage_map,
    }
