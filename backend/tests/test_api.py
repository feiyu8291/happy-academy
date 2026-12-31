import asyncio
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    from main import app

    with TestClient(app) as c:
        yield c


_PHONE_MAP = {
    "seedcheck": "13800000001",
    "alice": "13800000002",
    "bob": "13800000003",
    "charlie": "13800000004",
    "examboy": "13800000005",
    "wbkid": "13800000006",
}


def _register(client, phone: str, password: str = "pass1234", name: str = "测试宝宝", math_level: str = "K0"):
    phone_num = _PHONE_MAP.get(phone, phone)
    return client.post(
        "/api/auth/register",
        json={
            "phone": phone_num,
            "password": password,
            "name": name,
            "avatar": "🐭",
            "daily_limit": 10,
            "subject_levels": {"math": math_level, "english": "Pre-A1-0"},
        },
    )


def test_health_and_curriculum(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}

    curr = client.get("/api/curriculum").json()
    assert "math" in curr
    assert "english" in curr
    assert "chinese" in curr
    assert "science" in curr
    eng_codes = [x["level_code"] for x in curr["english"]]
    math_codes = [x["level_code"] for x in curr["math"]]
    assert eng_codes == ["K1", "K2", "K3", "G1", "G2", "G3"]
    assert math_codes == ["K1", "K2", "K3", "G1", "G2", "G3"]


def test_enriched_seed_data_and_math_modes(client):
    token = _register(client, "seedcheck", "1234", "Seed", "K1").json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    words = client.get("/api/english/words", headers=headers).json()
    scenarios = client.get("/api/english/scenarios", headers=headers).json()
    assert len(words) >= 430
    assert len(scenarios) >= 26
    assert any(w["level_code"] == "G3" for w in words)
    assert any(s["level_code"] == "G3" for s in scenarios)

    g3_math = client.get("/api/math/questions?level_code=G3&mode=mult_2digit&count=3", headers=headers).json()
    assert len(g3_math["questions"]) == 3
    for m_mode in ("clock_read", "rect_measure", "decimal_1d", "unit_time"):
        r = client.get(f"/api/math/questions?level_code=G3&mode={m_mode}&count=2", headers=headers).json()
        assert len(r["questions"]) == 2
        if m_mode == "clock_read":
            assert r["questions"][0]["clock"]["minute"] % 15 != 0
    g3_cn = client.get("/api/chinese/questions?level_code=G3&mode=idiom_fill&count=3", headers=headers).json()
    assert len(g3_cn["questions"]) == 3
    assert all(len(s["turns"]) >= 4 for s in scenarios)
    assert scenarios[0]["title"].startswith("1.")
    assert scenarios[-1]["title"].startswith("26.")

    # Legacy level mapping compatibility
    legacy_words = client.get("/api/english/words?level_code=Pre-A1-0", headers=headers).json()
    assert len(legacy_words) > 0

    # Unified math K1-G2 + legacy K0 compatibility
    for lvl in ("K0", "K1", "K2", "K3", "G1", "G2"):
        r = client.get(f"/api/math/questions?level_code={lvl}&count=3", headers=headers)
        assert r.status_code == 200
        assert len(r.json()["questions"]) == 3

    cmp_q = client.get("/api/math/questions?level_code=K3&count=3&mode=compare_count", headers=headers).json()
    assert cmp_q["questions"][0]["mode"] == "compare_count"
    assert cmp_q["questions"][0]["options"] == ["左边", "右边"]

    g2_q = client.get("/api/math/questions?level_code=G2&count=3&mode=mult_random", headers=headers).json()
    assert "formula_hint" in g2_q["questions"][0]

    rev = client.get("/api/math/wrong-review?level_code=G2&count=5", headers=headers)
    assert rev.status_code == 200
    assert len(rev.json()["questions"]) == 5


def test_multi_user_auth_and_profile_update(client):
    # Unauthenticated access rejected
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/math/questions").status_code == 401

    # Register 3 distinct users
    r1 = _register(client, "alice", "1234", "Alice", "K0")
    r2 = _register(client, "bob", "1234", "Bob", "G2")
    r3 = _register(client, "charlie", "1234", "Charlie", "G1")
    assert r1.status_code == 200
    assert r2.status_code == 200
    assert r3.status_code == 200

    # Duplicate phone rejected
    assert _register(client, "alice").status_code == 400

    # Wrong password rejected
    assert client.post("/api/auth/login", json={"phone": "13800000002", "password": "wrong"}).status_code == 401

    token_alice = r1.json()["access_token"]
    headers = {"Authorization": f"Bearer {token_alice}"}

    # Update profile info & password
    upd = client.patch(
        "/api/auth/me",
        headers=headers,
        json={
            "name": "小爱丽丝",
            "avatar": "🐰",
            "daily_limit": 15,
            "subject_levels": {"math": "G1"},
            "old_password": "1234",
            "new_password": "newpass99",
        },
    )
    assert upd.status_code == 200
    body = upd.json()
    assert body["name"] == "小爱丽丝"
    assert body["avatar"] == "🐰"
    assert body["daily_limit"] == 15
    assert body["subject_levels"]["math"] == "G1"

    # Old password fails, new password succeeds
    assert client.post("/api/auth/login", json={"phone": "13800000002", "password": "1234"}).status_code == 401
    assert client.post("/api/auth/login", json={"phone": "13800000002", "password": "newpass99"}).status_code == 200


def test_user_data_isolation_and_word_ownership(client, monkeypatch):
    from services import tts_service

    async def fake_tts(text, lang="en"):
        return None

    monkeypatch.setattr("routers.english.get_or_create_tts_audio", fake_tts)

    t_alice = _register(client, "alice", "1234", "Alice", "K0").json()["access_token"]
    t_bob = _register(client, "bob", "1234", "Bob", "G2").json()["access_token"]
    h_alice = {"Authorization": f"Bearer {t_alice}"}
    h_bob = {"Authorization": f"Bearer {t_bob}"}

    # Math generation & submission isolation
    for level in ("K0", "G1", "G2"):
        q = client.get(f"/api/math/questions?level_code={level}&count=5", headers=h_alice)
        assert q.status_code == 200
        assert len(q.json()["questions"]) == 5

    client.post(
        "/api/math/submit",
        headers=h_alice,
        json={"level_code": "K0", "item_key": "k0_count:4", "question_payload": {"q": "4"}, "is_correct": False},
    )
    client.post(
        "/api/math/submit",
        headers=h_bob,
        json={"level_code": "G2", "item_key": "g2_mult:3x4", "question_payload": {"q": "3x4"}, "is_correct": True},
    )

    s_alice = client.get("/api/auth/me/stats", headers=h_alice).json()
    s_bob = client.get("/api/auth/me/stats", headers=h_bob).json()
    assert s_alice["user"]["stars"] == 0
    assert len(s_alice["wrong_items"]) == 1
    assert s_bob["user"]["stars"] == 1
    assert len(s_bob["wrong_items"]) == 0

    # Word ownership: Alice creates custom word; Bob cannot delete Alice's word or system word
    w_res = client.post(
        "/api/english/words",
        headers=h_alice,
        json={"level_code": "Pre-A1-0", "category": "Custom", "word": "orange", "meaning_zh": "橙子", "emoji": "🍊"},
    )
    assert w_res.status_code == 200
    custom_id = w_res.json()["id"]

    # System word (id=1) cannot be deleted
    assert client.delete("/api/english/words/1", headers=h_bob).status_code == 403
    # Alice's word cannot be deleted by Bob
    assert client.delete(f"/api/english/words/{custom_id}", headers=h_bob).status_code == 403
    # Alice can delete her own word
    assert client.delete(f"/api/english/words/{custom_id}", headers=h_alice).status_code == 200


def test_tts_cache_hit(tmp_path, monkeypatch):
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    from services import tts_service

    calls = {"count": 0}

    class DummyCommunicate:
        def __init__(self, text, voice):
            calls["count"] += 1

        async def save(self, path):
            Path(path).write_bytes(b"FAKE_MP3_DATA")

    monkeypatch.setattr(tts_service.edge_tts, "Communicate", DummyCommunicate)

    u1 = asyncio.run(tts_service.get_or_create_tts_audio("hello apple", "en"))
    u2 = asyncio.run(tts_service.get_or_create_tts_audio("hello apple", "en"))
    assert u1 is not None and u1 == u2
    assert calls["count"] == 1


def test_assessment_threshold_and_exam_promotion(client):
    # All new users start at K1
    reg = _register(client, "examboy", "1234", "ExamBoy", "G2").json()
    assert reg["user"]["subject_levels"] == {"math": "K1", "english": "K1", "chinese": "K1"}
    headers = {"Authorization": f"Bearer {reg['access_token']}"}

    # 19 correct items -> still in_progress
    for i in range(19):
        client.post(
            "/api/math/submit",
            headers=headers,
            json={"level_code": "K1", "item_key": f"k1:{i}", "question_payload": {"q": i}, "is_correct": True},
        )
    assess19 = client.get("/api/auth/me/assessment", headers=headers).json()["math"]
    assert assess19["current_exam_ready"] is False
    assert assess19["levels"][0]["status"] == "in_progress"

    # 20th correct item -> exam_ready!
    client.post(
        "/api/math/submit",
        headers=headers,
        json={"level_code": "K1", "item_key": "k1:19", "question_payload": {"q": 19}, "is_correct": True},
    )
    assess20 = client.get("/api/auth/me/assessment", headers=headers).json()["math"]
    assert assess20["current_exam_ready"] is True
    assert assess20["levels"][0]["status"] == "exam_ready"

    # Fetch 10-question exam
    exam = client.get("/api/auth/me/exam?subject=math&level_code=K1", headers=headers).json()
    assert exam["total"] == 10
    assert len(exam["questions"]) == 10

    # Fail with 8/10 -> does not promote
    fail_res = client.post(
        "/api/auth/me/exam/submit",
        headers=headers,
        json={"subject": "math", "level_code": "K1", "score": 8, "total": 10},
    ).json()
    assert fail_res["passed"] is False
    assert fail_res["score"] == 80
    assert fail_res["total"] == 100
    assert fail_res["new_level"] == "K1"
    assert fail_res["stars"] == 20

    # Pass with 9/10 -> 90 points, promotes to K2 and +5 stars
    pass_res = client.post(
        "/api/auth/me/exam/submit",
        headers=headers,
        json={"subject": "math", "level_code": "K1", "score": 9, "total": 10},
    ).json()
    assert pass_res["passed"] is True
    assert pass_res["score"] == 90
    assert pass_res["new_level"] == "K2"
    assert pass_res["stars"] == 25

    # Skip-level placement exam: directly pass English G2 with 9/10
    eng_exam = client.get("/api/auth/me/exam?subject=english&level_code=G2", headers=headers).json()
    assert len(eng_exam["questions"]) == 10
    skip_res = client.post(
        "/api/auth/me/exam/submit",
        headers=headers,
        json={"subject": "english", "level_code": "G2", "score": 9, "total": 10},
    ).json()
    assert skip_res["passed"] is True
    assert skip_res["new_level"] == "G2"
    assert skip_res["stars"] == 30


def test_wrong_book_streak_mastery_and_removal(client):
    reg = _register(client, "wbkid", "1234", "WBKid").json()
    headers = {"Authorization": f"Bearer {reg['access_token']}"}
    q_payload = {"mode": "add_20", "prompt": "7 + 8 = ?", "answer": 15, "options": [14, 15, 16, 17]}

    # 1. Wrong once -> added to wrong_book with streak=0
    client.post(
        "/api/math/submit",
        headers=headers,
        json={"level_code": "G1", "item_key": "g1_add:7+8", "question_payload": q_payload, "is_correct": False},
    )
    stats = client.get("/api/auth/me/stats", headers=headers).json()
    assert len(stats["wrong_items"]) == 1
    assert stats["wrong_items"][0]["streak_correct"] == 0

    # 2. Correct twice -> streak becomes 2
    for _ in range(2):
        r = client.post(
            "/api/math/submit",
            headers=headers,
            json={"level_code": "G1", "item_key": "g1_add:7+8", "question_payload": q_payload, "is_correct": True},
        ).json()
        assert r["mastered_item"] is False

    stats2 = client.get("/api/auth/me/stats", headers=headers).json()
    assert stats2["wrong_items"][0]["streak_correct"] == 2

    # 3. Wrong again -> streak resets to 0, wrong_count becomes 2
    client.post(
        "/api/math/submit",
        headers=headers,
        json={"level_code": "G1", "item_key": "g1_add:7+8", "question_payload": q_payload, "is_correct": False},
    )
    stats3 = client.get("/api/auth/me/stats", headers=headers).json()
    assert stats3["wrong_items"][0]["streak_correct"] == 0
    assert stats3["wrong_items"][0]["wrong_count"] == 2

    # 4. Correct 3 times in a row -> mastered and removed from wrong_items!
    for i in range(3):
        r = client.post(
            "/api/math/submit",
            headers=headers,
            json={"level_code": "G1", "item_key": "g1_add:7+8", "question_payload": q_payload, "is_correct": True},
        ).json()
        assert r["mastered_item"] is (i == 2)

    stats_final = client.get("/api/auth/me/stats", headers=headers).json()
    assert len(stats_final["wrong_items"]) == 0
    assert stats_final["mastered_count"] == 1


def test_thinking_20_chapters():
    from subjects.math_engine import math_engine
    from subjects.thinking_engine import THINKING_CHAPTERS

    assert len(THINKING_CHAPTERS) >= 20
    for ch in THINKING_CHAPTERS:
        qs = math_engine.generate_questions(ch["level"], count=10, mode=ch["code"])
        assert len(qs) == 10
        keys = {q["item_key"] for q in qs}
        assert len(keys) == 10, f"{ch['code']} had duplicate keys in a 10-question round"
        for q in qs:
            assert q["mode"] == ch["code"]
            assert q["thinking_kind"]
            assert "answer" in q
            assert q["prompt"]
            if ch["code"] == "thinking_ch07_adv":
                assert q["thinking_data"]["size"] in (6, 7)
                assert len(q["thinking_data"]["walls"]) >= 6

        # 验证随机池足够丰富（连续抽 20 题不重复）
        qs20 = math_engine.generate_questions(ch["level"], count=20, mode=ch["code"])
        assert len({q["item_key"] for q in qs20}) >= 18, f"{ch['code']} pool too small"


def test_arithmetic_and_division_modes():
    from subjects.math_engine import math_engine

    cases = [
        ("K3", "sub_10"),
        ("K3", "div_share"),
        ("G1", "div_share"),
        ("G1", "arith_fill"),
        ("G1", "arith_chain"),
        ("G1", "arith_compare"),
        ("G2", "sub_100"),
        ("G2", "arith_mix_100"),
        ("G2", "div_table"),
        ("G2", "div_fill"),
        ("G2", "div_remainder"),
    ]
    for lvl, mode in cases:
        qs = math_engine.generate_questions(lvl, count=5, mode=mode)
        assert len(qs) == 5
        for q in qs:
            assert q["mode"] == mode
            assert q["answer"] in q["options"]
            if mode == "div_remainder":
                assert "余" in str(q["answer"])


def test_chinese_155_poems_and_modes():
    from subjects.chinese_engine import POEMS_CACHE, chinese_engine

    assert len(POEMS_CACHE) == 155
    for p in POEMS_CACHE:
        assert p["title"]
        assert len(p["lines"]) >= 1
        assert len(p["lines"][0]["pinyin"]) == len(p["lines"][0]["chars"])

    for mode in ["pinyin_tone", "pinyin_initial", "pinyin_final", "pinyin_blend", "poetry_fill", "poetry_next", "hanzi_pick"]:
        qs = chinese_engine.generate_questions("K1", count=5, mode=mode)
        assert len(qs) == 5
        for q in qs:
            assert q["answer"] in q["options"]


def test_daily_checkin_and_chinese_endpoints(client):
    reg = client.post(
        "/api/auth/register",
        json={"phone": "13800000007", "password": "pass1234", "name": "打卡宝"},
    )
    assert reg.status_code == 200
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    # 1. Poems endpoint returns all 155
    poems_res = client.get("/api/chinese/poems", headers=headers)
    assert poems_res.status_code == 200
    assert poems_res.json()["total"] == 155
    assert len(poems_res.json()["poems"]) == 155

    # 2. Checkin tasks (progress & random)
    for mode in ("progress", "random"):
        t_res = client.get(f"/api/checkin/tasks?mode={mode}", headers=headers)
        assert t_res.status_code == 200
        data = t_res.json()
        assert data["total"] == 9
        assert {t["subject"] for t in data["tasks"]} == {"math", "english", "chinese"}

    # 3. Complete daily checkin -> +3 stars, streak=1, first_checkin unlocked
    c_res = client.post(
        "/api/checkin/complete",
        headers=headers,
        json={"mode": "progress", "completed_count": 9, "target_count": 9},
    )
    assert c_res.status_code == 200
    c_data = c_res.json()
    assert c_data["bonus_stars"] == 3
    assert c_data["stars"] == 3
    assert c_data["status"]["streak"] == 1
    assert c_data["status"]["today_completed"] is True
    assert "初出茅庐" in c_data["newly_unlocked"]


def test_stage_map_placement_and_review_bonus(client):
    reg = client.post(
        "/api/auth/register",
        json={"phone": "13800000008", "password": "pass1234", "name": "闯关宝"},
    )
    assert reg.status_code == 200
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    # 1. Stage map initially has K1 s001 unlocked, s002 locked, and Math has ~95 stages across theme units
    s_res = client.get("/api/curriculum/stages?subject=math", headers=headers)
    assert s_res.status_code == 200
    s_data = s_res.json()
    assert s_data["total_stages"] >= 90
    assert s_data["next_stage"]["level_code"] == "K1"
    assert s_data["next_stage"]["stage_code"] == "s001"
    k1_unit1 = s_data["levels"][0]["units"][0]
    assert k1_unit1["stages"][0]["unlocked"] is True
    assert k1_unit1["stages"][1]["unlocked"] is False
    assert k1_unit1["stages"][-1]["is_unit_exam"] is True

    # Fetch stage questions for Unit 1 exam (s007)
    q_res = client.get("/api/curriculum/stages/questions?subject=math&level_code=K1&stage_code=s007", headers=headers)
    assert q_res.status_code == 200
    assert q_res.json()["is_unit_exam"] is True
    assert len(q_res.json()["questions"]) == 10

    # 2. Submit K1 s001 with 8/10 -> 2★, global bonus +4 stars, unlocks s002
    sub_res = client.post(
        "/api/curriculum/stages/submit",
        headers=headers,
        json={"subject": "math", "level_code": "K1", "stage_code": "s001", "score": 8, "total": 10},
    )
    assert sub_res.status_code == 200
    sub_data = sub_res.json()
    assert sub_data["earned_stars"] == 2
    assert sub_data["global_bonus_delta"] == 4
    assert sub_data["passed"] is True
    assert sub_data["stars"] == 4
    assert sub_data["stage_map"]["levels"][0]["units"][0]["stages"][1]["unlocked"] is True

    # 3. Placement quiz -> pass K1 & K2, fail K3 -> assigns K3 and skips K1, K2
    m_quiz = client.get("/api/curriculum/placement?subject=math", headers=headers)
    assert m_quiz.status_code == 200
    assert m_quiz.json()["total"] == 10
    for mq in m_quiz.json()["questions"]:
        assert len(mq["options"]) >= 3
        assert mq["answer"] in mq["options"]

    p_quiz = client.get("/api/curriculum/placement?subject=english", headers=headers)
    assert p_quiz.status_code == 200
    assert p_quiz.json()["total"] == 10

    p_sub = client.post(
        "/api/curriculum/placement/submit",
        headers=headers,
        json={
            "subject": "english",
            "answers": [
                {"level_code": "K1", "is_correct": True},
                {"level_code": "K1", "is_correct": True},
                {"level_code": "K2", "is_correct": True},
                {"level_code": "K2", "is_correct": False},
                {"level_code": "K3", "is_correct": False},
                {"level_code": "K3", "is_correct": False},
            ],
        },
    )
    assert p_sub.status_code == 200
    p_data = p_sub.json()
    assert p_data["assigned_level"] == "K3"
    assert p_data["skipped_levels"] == ["K1", "K2"]
    assert p_data["stage_map"]["next_stage"]["level_code"] == "K3"

    # 4. Checkin tasks return stage_summary & review_pairs, auto-advance stages, and review-bonus awards +2 once
    t_res = client.get("/api/checkin/tasks?mode=progress", headers=headers).json()
    assert len(t_res["review_pairs"]) == 6
    assert "math" in t_res["stage_summary"]
    c_res = client.post(
        "/api/checkin/complete",
        headers=headers,
        json={
            "mode": "progress",
            "completed_count": 9,
            "target_count": 9,
            "subject_correct": {"math": 3, "english": 3, "chinese": 3},
        },
    ).json()
    assert len(c_res["stage_advances"]) == 3

    # 4b. Unit exam (s007) requires >= 80% (7/10 fails, 8/10 passes with +10 graduation bonus)
    fail_exam = client.post(
        "/api/curriculum/stages/submit",
        headers=headers,
        json={"subject": "math", "level_code": "K1", "stage_code": "s007", "score": 7, "total": 10},
    ).json()
    assert fail_exam["is_unit_exam"] is True
    assert fail_exam["passed"] is False
    pass_exam = client.post(
        "/api/curriculum/stages/submit",
        headers=headers,
        json={"subject": "math", "level_code": "K1", "stage_code": "s007", "score": 8, "total": 10},
    ).json()
    assert pass_exam["passed"] is True
    assert pass_exam["graduation_bonus"] == 10
    b1 = client.post("/api/checkin/review-bonus", headers=headers).json()
    assert b1["awarded"] is True
    assert b1["bonus_stars"] == 2
    b2 = client.post("/api/checkin/review-bonus", headers=headers).json()
    assert b2["awarded"] is False
    assert b2["bonus_stars"] == 0

    # 5. Pinyin audio files live in backend/static/pinyin_audio and resolve to /media/pinyin_audio/
    from core.config import get_static_dir
    from subjects.chinese_engine import _pinyin_audio_url
    project_pinyin = get_static_dir() / "pinyin_audio"
    assert (project_pinyin / "a1.mp3").exists()
    assert _pinyin_audio_url("a1.mp3") == "/media/pinyin_audio/a1.mp3"

    # 6. Phone registration and login
    bad_phone = client.post(
        "/api/auth/register",
        json={"phone": "12345", "password": "pass1234", "name": "错号", "avatar": "🐭"},
    )
    assert bad_phone.status_code == 422
    ph_reg = client.post(
        "/api/auth/register",
        json={"phone": "13800138000", "password": "pass1234", "name": "手机宝", "avatar": "🐯"},
    )
    assert ph_reg.status_code == 200
    assert ph_reg.json()["user"]["subject_levels"]["chinese"] == "K1"
    ph_login = client.post(
        "/api/auth/login",
        json={"phone": "13800138000", "password": "pass1234"},
    )
    assert ph_login.status_code == 200
    assert ph_login.json()["user"]["name"] == "手机宝"
