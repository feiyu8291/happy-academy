from datetime import datetime, timezone
import aiosqlite

from core.config import get_data_dir, get_db_path, get_media_dir


def ensure_dirs() -> None:
    data_dir = get_data_dir()
    media_dir = get_media_dir()
    (media_dir / "audio").mkdir(parents=True, exist_ok=True)
    (media_dir / "images").mkdir(parents=True, exist_ok=True)
    data_dir.mkdir(parents=True, exist_ok=True)


async def get_db() -> aiosqlite.Connection:
    ensure_dirs()
    conn = await aiosqlite.connect(str(get_db_path()))
    conn.row_factory = aiosqlite.Row
    await conn.execute("PRAGMA journal_mode=WAL;")
    await conn.execute("PRAGMA busy_timeout=5000;")
    return conn


async def init_db() -> None:
    ensure_dirs()
    conn = await get_db()
    try:
        await conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                phone TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                name TEXT NOT NULL,
                avatar TEXT NOT NULL DEFAULT '🐻',
                stars INTEGER NOT NULL DEFAULT 0,
                daily_limit INTEGER NOT NULL DEFAULT 10,
                makeup_cards INTEGER NOT NULL DEFAULT 1,
                high_score_count INTEGER NOT NULL DEFAULT 0,
                last_card_exchange_week TEXT NOT NULL DEFAULT '',
                subject_levels TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS curriculum_levels (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                subject TEXT NOT NULL,
                level_code TEXT NOT NULL,
                display_name TEXT NOT NULL,
                description TEXT NOT NULL,
                is_enabled INTEGER NOT NULL DEFAULT 1,
                sort_order INTEGER NOT NULL DEFAULT 0,
                UNIQUE(subject, level_code)
            );

            CREATE TABLE IF NOT EXISTS practice_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                subject TEXT NOT NULL,
                level_code TEXT NOT NULL,
                item_key TEXT NOT NULL,
                question_payload TEXT NOT NULL,
                is_correct INTEGER NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_practice_user_subject
                ON practice_records(user_id, subject, level_code);

            CREATE TABLE IF NOT EXISTS english_scenarios (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                owner_id INTEGER,
                level_code TEXT NOT NULL,
                title TEXT NOT NULL,
                scene_emoji TEXT NOT NULL,
                image_url TEXT NOT NULL DEFAULT '',
                turns_json TEXT NOT NULL,
                sort_order INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS english_words (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                owner_id INTEGER,
                level_code TEXT NOT NULL,
                category TEXT NOT NULL,
                word TEXT NOT NULL,
                ipa TEXT NOT NULL DEFAULT '',
                meaning_zh TEXT NOT NULL,
                example_sentence TEXT NOT NULL DEFAULT '',
                emoji TEXT NOT NULL DEFAULT '🌟',
                image_url TEXT NOT NULL DEFAULT '',
                audio_url TEXT NOT NULL DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS exam_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                subject TEXT NOT NULL,
                level_code TEXT NOT NULL,
                target_level TEXT NOT NULL,
                score INTEGER NOT NULL,
                total INTEGER NOT NULL,
                passed INTEGER NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_exam_user_subject
                ON exam_records(user_id, subject, level_code);

            CREATE TABLE IF NOT EXISTS wrong_book (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                subject TEXT NOT NULL,
                level_code TEXT NOT NULL,
                item_key TEXT NOT NULL,
                question_snapshot TEXT NOT NULL,
                wrong_count INTEGER NOT NULL DEFAULT 1,
                streak_correct INTEGER NOT NULL DEFAULT 0,
                mastered INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL,
                UNIQUE(user_id, subject, level_code, item_key)
            );

            CREATE INDEX IF NOT EXISTS idx_wrong_book_user
                ON wrong_book(user_id, mastered, subject);

                CREATE TABLE IF NOT EXISTS daily_checkins (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    checkin_date TEXT NOT NULL,
                    mode TEXT NOT NULL DEFAULT 'progress',
                    completed_count INTEGER NOT NULL DEFAULT 0,
                    target_count INTEGER NOT NULL DEFAULT 6,
                    is_completed INTEGER NOT NULL DEFAULT 0,
                    is_freeze INTEGER NOT NULL DEFAULT 0,
                    stars_earned INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    UNIQUE(user_id, checkin_date)
                );

                CREATE TABLE IF NOT EXISTS user_badges (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    badge_code TEXT NOT NULL,
                    unlocked_at TEXT NOT NULL,
                    UNIQUE(user_id, badge_code)
                );

                CREATE TABLE IF NOT EXISTS user_study_daily (
                    user_id INTEGER NOT NULL,
                    study_date TEXT NOT NULL,
                    seconds INTEGER NOT NULL DEFAULT 0,
                    PRIMARY KEY (user_id, study_date)
                );

                CREATE TABLE IF NOT EXISTS stage_progress (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    subject TEXT NOT NULL,
                    level_code TEXT NOT NULL,
                    stage_code TEXT NOT NULL,
                    stars INTEGER NOT NULL DEFAULT 0,
                    best_score INTEGER NOT NULL DEFAULT 0,
                    attempts INTEGER NOT NULL DEFAULT 0,
                    skipped_by_placement INTEGER NOT NULL DEFAULT 0,
                    updated_at TEXT NOT NULL,
                    UNIQUE(user_id, subject, level_code, stage_code)
                );
            """
        )
        await conn.commit()

        # Safe column migration for existing databases
        cols_cur = await conn.execute("PRAGMA table_info(english_words)")
        word_cols = {r[1] for r in await cols_cur.fetchall()}
        if "ipa" not in word_cols:
            await conn.execute("ALTER TABLE english_words ADD COLUMN ipa TEXT NOT NULL DEFAULT ''")
            await conn.commit()

        user_cols_cur = await conn.execute("PRAGMA table_info(users)")
        user_cols = {r[1] for r in await user_cols_cur.fetchall()}
        if "makeup_cards" not in user_cols:
            await conn.execute("ALTER TABLE users ADD COLUMN makeup_cards INTEGER NOT NULL DEFAULT 1")
        if "high_score_count" not in user_cols:
            await conn.execute("ALTER TABLE users ADD COLUMN high_score_count INTEGER NOT NULL DEFAULT 0")
        if "last_card_exchange_week" not in user_cols:
            await conn.execute("ALTER TABLE users ADD COLUMN last_card_exchange_week TEXT NOT NULL DEFAULT ''")
        await conn.commit()

        from seed_data import seed_initial_data
        await seed_initial_data(conn)
    finally:
        await conn.close()


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()
