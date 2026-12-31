export interface User {
  id: number;
  phone: string;
  name: string;
  avatar: string;
  stars: number;
  daily_limit: number;
  subject_levels: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export interface LevelAssessmentItem {
  level_code: string;
  total_count: number;
  recent_count: number;
  recent_accuracy: number;
  best_exam_score: number;
  status: "in_progress" | "exam_ready" | "passed";
}

export interface SubjectAssessment {
  subject: "math" | "english" | "chinese";
  current_level: string;
  next_level: string | null;
  current_exam_ready: boolean;
  min_practice_count: number;
  min_practice_accuracy: number;
  exam_total: number;
  exam_pass_score: number;
  levels: LevelAssessmentItem[];
  recent_exams: {
    level_code: string;
    target_level: string;
    score: number;
    total: number;
    passed: number;
    created_at: string;
  }[];
}

export interface AssessmentResponse {
  math: SubjectAssessment;
  english: SubjectAssessment;
  chinese: SubjectAssessment;
}

export interface WrongBookItem {
  id: number;
  subject: "math" | "english" | "chinese";
  level_code: string;
  item_key: string;
  question_payload: Record<string, unknown>;
  wrong_count: number;
  streak_correct: number;
  target_streak: number;
}

export interface ExamPayload {
  subject: "math" | "english" | "chinese";
  level_code: string;
  total: number;
  pass_score: number;
  questions: (MathQuestion & {
    options?: (number | string | { word: string; emoji: string })[];
  })[];
}

export interface CurriculumLevel {
  subject: string;
  level_code: string;
  display_name: string;
  description: string;
  is_enabled: boolean;
  sort_order: number;
}

export type CurriculumMap = Record<string, CurriculumLevel[]>;

export interface MathQuestion {
  level_code: string;
  mode: string;
  item_key: string;
  prompt: string;
  emoji?: string;
  count?: number;
  animal_emoji?: string;
  food_emoji?: string;
  target_count?: number;
  group_a?: { emoji: string; name: string; count: number };
  group_b?: { emoji: string; name: string; count: number };
  a?: number;
  b?: number;
  op?: string;
  product?: number;
  formula_hint?: string;
  visual_hint?: boolean;
  thinking_kind?: string;
  thinking_data?: Record<string, unknown>;
  clock?: { hour: number; minute: number };
  shop?: {
    item_emoji: string;
    item_name: string;
    price?: number;
    paid?: number;
    items?: { emoji: string; name: string; qty: number; price?: number }[];
  };
  sequence?: (number | null)[];
  shape_board?: {
    target_label: string;
    target_count: number;
    items: { id: number; kind: string; label: string; color: string; is_target: boolean }[];
  };
  sort_board?: {
    cat_a: string;
    cat_b: string;
    items: { id: number; label: string; emoji?: string; shape?: string; color?: string; category: string }[];
  };
  split_hint?: {
    method: string;
    a: number;
    b: number;
    op: string;
    part1: number;
    part2: number;
    step1?: number;
    result: number;
    ask?: string;
  };
  tts_text?: string;
  audio_url?: string;
  tone_index?: number;
  pinyin_hint?: string;
  poem_line?: string;
  poem_pinyin?: string;
  options?: (number | string)[];
  answer: number | string;
}

export interface PoemLine {
  text: string;
  chars: string[];
  pinyin: string[];
}

export interface PoemItem {
  id: number;
  title: string;
  author: string;
  dynasty: string;
  grade: string;
  level_code: string;
  source_tag?: string;
  theme_tag?: string;
  audio_url?: string;
  meaning: string;
  lines: PoemLine[];
}

export interface EnglishWord {
  id: number;
  owner_id: number | null;
  level_code: string;
  category: string;
  word: string;
  ipa?: string;
  meaning_zh: string;
  example_sentence: string;
  emoji: string;
  image_url: string;
  audio_url: string;
}

export interface ScenarioOption {
  text: string;
  zh: string;
  emoji: string;
  is_correct: boolean;
}

export interface ScenarioTurn {
  speaker: string;
  prompt: string;
  prompt_zh: string;
  options: ScenarioOption[];
}

export interface EnglishScenario {
  id: number;
  owner_id: number | null;
  level_code: string;
  title: string;
  scene_emoji: string;
  image_url: string;
  turns: ScenarioTurn[];
}


export interface CheckinBadge {
  code: string;
  title: string;
  desc: string;
  emoji: string;
  days: number;
  metric?: "streak" | "total";
  progress?: number;
  unlocked: boolean;
  unlocked_at: string | null;
}

export interface CheckinStatus {
  today: string;
  today_completed: boolean;
  today_mode: string;
  streak: number;
  total_days: number;
  can_freeze_yesterday: boolean;
  makeup_cards?: number;
  max_makeup_cards?: number;
  high_score_count?: number;
  high_score_target?: number;
  exchange_card_stars?: number;
  exchanged_this_week?: boolean;
  can_exchange_card?: boolean;
  prev_month_prefix?: string;
  prev_month_days?: { date: string; is_freeze: boolean; mode: string }[];
  month_days: { date: string; is_freeze: boolean; mode: string }[];
  badges: CheckinBadge[];
}

export interface StageItem {
  level_code: string;
  stage_code: string;
  order: number;
  unit_index: number;
  unit_title: string;
  mode: string;
  title: string;
  topic_title?: string;
  topic_desc?: string;
  step_label?: string;
  desc: string;
  emoji: string;
  question_count: number;
  is_unit_exam?: boolean;
  stars: number;
  best_score: number;
  attempts: number;
  skipped_by_placement: boolean;
  passed: boolean;
  unlocked: boolean;
}

export interface StageUnitGroup {
  unit_index: number;
  unit_title: string;
  level_code: string;
  cleared_count: number;
  total_count: number;
  stages: StageItem[];
}

export interface StageLevelGroup {
  level_code: string;
  label: string;
  cleared_count: number;
  total_count: number;
  units: StageUnitGroup[];
}

export interface StageMapResponse {
  subject: "math" | "chinese" | "english";
  total_cleared: number;
  total_stages: number;
  next_stage: { level_code: string; stage_code: string; order: number; unit_index: number; title: string };
  levels: StageLevelGroup[];
}

export interface CheckinReviewPair {
  id: number;
  subject: "math" | "english" | "chinese";
  prompt: string;
  answer: string;
  emoji: string;
  tts_text?: string;
  tts_lang?: "zh" | "en";
}
