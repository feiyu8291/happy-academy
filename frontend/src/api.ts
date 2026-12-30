import type {
  AssessmentResponse,
  CheckinStatus,
  CurriculumMap,
  EnglishScenario,
  EnglishWord,
  ExamPayload,
  MathQuestion,
  PoemItem,
  User,
  WrongBookItem,
} from "./types";

const TOKEN_KEY = "kids_study_token";
const SAVED_ACCOUNTS_KEY = "kids_study_saved_accounts";

export interface SavedAccount {
  token: string;
  id: number;
  phone: string;
  name: string;
  avatar: string;
  stars: number;
}

export function getSavedAccounts(): SavedAccount[] {
  try {
    const raw = localStorage.getItem(SAVED_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Save or refresh an account's JWT token in this browser for one-tap switching (no plaintext password stored). */
export function saveAccount(token: string, user: User): SavedAccount[] {
  const list = getSavedAccounts().filter((a) => a.id !== user.id);
  const next: SavedAccount[] = [
    { token, id: user.id, phone: user.phone, name: user.name, avatar: user.avatar, stars: user.stars },
    ...list,
  ];
  localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(next));
  return next;
}

export function removeSavedAccount(userId: number): SavedAccount[] {
  const next = getSavedAccounts().filter((a) => a.id !== userId);
  localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(next));
  return next;
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) {
    setStoredToken(null);
  }
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    const raw = await res.text();
    if (raw) {
      try {
        const data = JSON.parse(raw);
        message = data?.detail ? String(data.detail) : raw;
      } catch {
        message = raw;
      }
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  register: (payload: {
    phone: string;
    password: string;
    name: string;
    avatar: string;
    daily_limit: number;
    subject_levels: Record<string, string>;
  }) =>
    request<{ access_token: string; token_type: string; user: User }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  login: (payload: { phone: string; password: string }) =>
    request<{ access_token: string; token_type: string; user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getMe: () => request<User>("/api/auth/me"),

  updateMe: (payload: {
    name?: string;
    avatar?: string;
    daily_limit?: number;
    subject_levels?: Record<string, string>;
    old_password?: string;
    new_password?: string;
  }) =>
    request<User>("/api/auth/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  getMyStats: () =>
    request<{
      user: User;
      by_subject: { subject: string; total: number; correct: number }[];
      wrong_items: WrongBookItem[];
      mastered_count: number;
      target_streak: number;
      study_time?: {
        today_seconds: number;
        week_seconds: number;
        total_seconds: number;
        recent_7_days: { date: string; label: string; seconds: number }[];
      };
    }>("/api/auth/me/stats"),

  recordStudyHeartbeat: (seconds: number) =>
    request<{ today_seconds: number }>("/api/auth/me/study-heartbeat", {
      method: "POST",
      body: JSON.stringify({ seconds }),
    }),

  getAssessment: () => request<AssessmentResponse>("/api/auth/me/assessment"),

  startExam: (subject: "math" | "english" | "chinese", levelCode: string) => {
    const params = new URLSearchParams({ subject, level_code: levelCode });
    return request<ExamPayload>(`/api/auth/me/exam?${params}`);
  },

  submitExam: (payload: {
    subject: "math" | "english" | "chinese";
    level_code: string;
    score: number;
    total: number;
  }) =>
    request<{
      passed: boolean;
      score: number;
      total: number;
      new_level: string;
      stars: number;
      subject_levels: Record<string, string>;
    }>("/api/auth/me/exam/submit", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getCurriculum: () => request<CurriculumMap>("/api/curriculum"),

  getMathQuestions: (levelCode: string, count = 10, mode?: string) => {
    const params = new URLSearchParams({ level_code: levelCode, count: String(count) });
    if (mode) params.set("mode", mode);
    return request<{ level_code: string; questions: MathQuestion[] }>(`/api/math/questions?${params}`);
  },

  getChineseQuestions: (levelCode: string, count = 10, mode?: string) => {
    const params = new URLSearchParams({ level_code: levelCode, count: String(count) });
    if (mode) params.set("mode", mode);
    return request<{ questions: MathQuestion[] }>(`/api/chinese/questions?${params}`);
  },

  submitChinese: (payload: {
    level_code: string;
    item_key: string;
    question_payload: Record<string, unknown>;
    is_correct: boolean;
  }) =>
    request<{ stars: number; mastered_item?: boolean }>("/api/chinese/submit", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listPoems: (grade?: string, q?: string, source?: string, theme?: string) => {
    const params = new URLSearchParams();
    if (grade && grade !== "ALL") params.set("grade", grade);
    if (q && q.trim()) params.set("q", q.trim());
    if (source && source !== "ALL") params.set("source", source);
    if (theme && theme !== "ALL") params.set("theme", theme);
    return request<{ total: number; poems: PoemItem[] }>(`/api/chinese/poems?${params}`);
  },

  getPinyinChart: () =>
    request<{
      simple_finals: { symbol: string; tts: string; tones: string[]; word: string }[];
      initials: { symbol: string; tts: string; example: string }[];
      compound_finals: { symbol: string; tts: string; example: string }[];
      hanzi: { char: string; pinyin: string; emoji: string; word: string; level: string }[];
    }>("/api/chinese/pinyin-chart"),

  getCheckinStatus: () => request<CheckinStatus>("/api/checkin/status"),

  getCheckinMonthDays: (month: string) =>
    request<{ month: string; days: { date: string; is_freeze: boolean; mode: string }[] }>(
      `/api/checkin/month?month=${encodeURIComponent(month)}`,
    ),

  getCheckinTasks: (mode: "progress" | "random" = "progress") =>
    request<{
      mode: string;
      total: number;
      tasks: (MathQuestion & { subject: "math" | "english" | "chinese"; options?: any[] })[];
      stage_summary?: Record<string, { level_code: string; stage_code: string; title: string }>;
      review_pairs?: import("./types").CheckinReviewPair[];
    }>(`/api/checkin/tasks?mode=${mode}`),

  claimCheckinReviewBonus: () =>
    request<{ awarded: boolean; bonus_stars: number; stars: number }>("/api/checkin/review-bonus", {
      method: "POST",
    }),

  getStageMap: (subject: "math" | "chinese" | "english") =>
    request<import("./types").StageMapResponse>(`/api/curriculum/stages?subject=${subject}`),

  getStageQuestions: (subject: "math" | "chinese" | "english", levelCode: string, stageCode: string) => {
    const params = new URLSearchParams({ subject, level_code: levelCode, stage_code: stageCode });
    return request<{
      subject: string;
      level_code: string;
      stage: { code: string; title: string; mode: string };
      questions?: MathQuestion[];
      words?: EnglishWord[];
      pool?: EnglishWord[];
    }>(`/api/curriculum/stages/questions?${params}`);
  },

  submitStageResult: (payload: {
    subject: "math" | "chinese" | "english";
    level_code: string;
    stage_code: string;
    score: number;
    total: number;
  }) =>
    request<{
      earned_stars: number;
      global_bonus_delta: number;
      passed: boolean;
      stars: number;
      stage_map: import("./types").StageMapResponse;
    }>("/api/curriculum/stages/submit", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getPlacementQuiz: (subject: "math" | "chinese" | "english") =>
    request<{ subject: string; total: number; questions: (MathQuestion & { level_code: string; subject: string; options?: any[] })[] }>(
      `/api/curriculum/placement?subject=${subject}`
    ),

  submitPlacementQuiz: (payload: {
    subject: "math" | "chinese" | "english";
    answers: { level_code: string; is_correct: boolean }[];
  }) =>
    request<{
      subject: string;
      assigned_level: string;
      skipped_levels: string[];
      subject_levels: Record<string, string>;
      stage_map: import("./types").StageMapResponse;
    }>("/api/curriculum/placement/submit", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  completeCheckin: (payload: {
    mode: string;
    completed_count: number;
    target_count: number;
    subject_correct?: Record<string, number>;
  }) =>
    request<{
      already_done: boolean;
      bonus_stars: number;
      earned_makeup_cards?: number;
      stars: number;
      newly_unlocked: string[];
      stage_advances?: {
        subject: string;
        level_code: string;
        stage_code: string;
        title: string;
        score: number;
        passed_now: boolean;
      }[];
      status: CheckinStatus;
    }>("/api/checkin/complete", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  freezeCheckin: () =>
    request<CheckinStatus>("/api/checkin/freeze", {
      method: "POST",
    }),

  makeupCheckin: (targetDate: string) =>
    request<{ target_date: string; newly_unlocked: string[]; status: CheckinStatus }>("/api/checkin/makeup", {
      method: "POST",
      body: JSON.stringify({ target_date: targetDate }),
    }),

  exchangeMakeupCard: () =>
    request<{ stars: number; status: CheckinStatus }>("/api/checkin/exchange-card", {
      method: "POST",
    }),

  getMathWrongReview: (levelCode: string, count = 10) => {
    const params = new URLSearchParams({ level_code: levelCode, count: String(count) });
    return request<{ level_code: string; wrong_count: number; questions: MathQuestion[] }>(
      `/api/math/wrong-review?${params}`
    );
  },

  submitMath: (payload: {
    level_code: string;
    item_key: string;
    question_payload: Record<string, unknown>;
    is_correct: boolean;
  }) =>
    request<{
      ok: boolean;
      stars: number;
      streak_correct: number;
      target_streak: number;
      mastered_item: boolean;
    }>("/api/math/submit", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getWords: (levelCode?: string) => {
    const q = levelCode ? `?level_code=${encodeURIComponent(levelCode)}` : "";
    return request<EnglishWord[]>(`/api/english/words${q}`);
  },

  createWord: (payload: {
    level_code: string;
    category: string;
    word: string;
    meaning_zh: string;
    example_sentence: string;
    emoji: string;
  }) =>
    request<EnglishWord>("/api/english/words", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteWord: (id: number) =>
    request<{ ok: boolean }>(`/api/english/words/${id}`, { method: "DELETE" }),

  getScenarios: (levelCode?: string) => {
    const q = levelCode ? `?level_code=${encodeURIComponent(levelCode)}` : "";
    return request<EnglishScenario[]>(`/api/english/scenarios${q}`);
  },

  submitEnglish: (payload: {
    level_code: string;
    item_key: string;
    question_payload: Record<string, unknown>;
    is_correct: boolean;
  }) =>
    request<{
      ok: boolean;
      stars: number;
      streak_correct: number;
      target_streak: number;
      mastered_item: boolean;
    }>("/api/english/submit", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getTTSUrl: (text: string, lang: "en" | "zh" = "en") =>
    request<{ audio_url: string | null; fallback_text: string }>("/api/english/tts", {
      method: "POST",
      body: JSON.stringify({ text, lang }),
    }),
};
