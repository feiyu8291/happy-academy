import { useEffect, useRef, useState } from "react";
import { Eye, Lock, ShieldAlert, Sparkles, Volume2 } from "lucide-react";
import { api } from "../api";
import { playSpeech } from "../utils/audio";

const STUDY_LIMIT_SEC = 20 * 60; // 20 minutes per session
const REST_LIMIT_SEC = 10 * 60; // 10 minutes mandatory rest
const WARN_REMAINING_SEC = 2 * 60; // Warn when 2 minutes left
const IDLE_PAUSE_MS = 3 * 60 * 1000; // Pause counting after 3 minutes of inactivity

interface GuardStorage {
  studySeconds: number;
  restUntil: number;
}

const EYE_CARE_EXAMPLES = [
  {
    id: "far",
    title: "远眺绿树",
    desc: "看窗外 20 米外远方 20 秒",
    speech: "看看窗外二十米以外的绿树或远方，坚持二十秒，让眼睛放松一下。",
    bg: "bg-emerald-50/90 border-emerald-200 hover:border-emerald-400",
    titleCls: "text-emerald-800",
  },
  {
    id: "massage",
    title: "眼保健操",
    desc: "闭眼轻揉眉头与眼眶 8 拍",
    speech: "轻轻闭上眼睛，用手指腹轻揉眉头和眼眶四周，跟着节奏做八拍眼保健操。",
    bg: "bg-amber-50/90 border-amber-200 hover:border-amber-400",
    titleCls: "text-amber-800",
  },
  {
    id: "roll",
    title: "闭目转眼球",
    desc: "闭眼上下左右慢转 4 圈",
    speech: "轻轻闭上眼睛，眼球向上、向下、向左、向右慢慢转动四圈。",
    bg: "bg-sky-50/90 border-sky-200 hover:border-sky-400",
    titleCls: "text-sky-800",
  },
  {
    id: "water",
    title: "起身喝温水",
    desc: "站起来伸懒腰喝半杯温水",
    speech: "离开屏幕站起来伸个懒腰，再喝半杯温水活动一下身体吧。",
    bg: "bg-teal-50/90 border-teal-200 hover:border-teal-400",
    titleCls: "text-teal-800",
  },
] as const;

function EyeCareExampleSvg({ kind }: { kind: (typeof EYE_CARE_EXAMPLES)[number]["id"] }) {
  if (kind === "far") {
    return (
      <svg viewBox="0 0 64 48" className="w-14 h-11 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="56" height="40" rx="8" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="2" />
        <path d="M8 38 L22 22 L34 32 L46 18 L56 38 Z" fill="#86efac" />
        <circle cx="48" cy="14" r="4" fill="#fde047" />
        <circle cx="15" cy="24" r="5" fill="#16a34a" />
        <rect x="13.5" y="29" width="3" height="7" fill="#92400e" />
        <line x1="20" y1="24" x2="43" y2="16" stroke="#0284c7" strokeWidth="1.8" strokeDasharray="3 2" />
      </svg>
    );
  }
  if (kind === "massage") {
    return (
      <svg viewBox="0 0 64 48" className="w-14 h-11 shrink-0" aria-hidden="true">
        <circle cx="32" cy="25" r="18" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" />
        <path d="M21 23 Q24 26 27 23" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
        <path d="M37 23 Q40 26 43 23" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
        <path d="M27 32 Q32 36 37 32" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round" />
        <circle cx="23" cy="18" r="3" fill="#fb7185" opacity="0.85" />
        <circle cx="41" cy="18" r="3" fill="#fb7185" opacity="0.85" />
      </svg>
    );
  }
  if (kind === "roll") {
    return (
      <svg viewBox="0 0 64 48" className="w-14 h-11 shrink-0" aria-hidden="true">
        <ellipse cx="32" cy="24" rx="20" ry="12" fill="#ffffff" stroke="#0ea5e9" strokeWidth="2" />
        <circle cx="32" cy="24" r="6" fill="#0284c7" />
        <circle cx="34" cy="22" r="2" fill="#ffffff" />
        <path d="M16 14 A18 14 0 0 1 48 14" fill="none" stroke="#38bdf8" strokeWidth="2" strokeDasharray="3 2" />
        <path d="M48 34 A18 14 0 0 1 16 34" fill="none" stroke="#38bdf8" strokeWidth="2" strokeDasharray="3 2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 48" className="w-14 h-11 shrink-0" aria-hidden="true">
      <path d="M20 14 L44 14 L40 42 L24 42 Z" fill="#ccfbf1" stroke="#14b8a6" strokeWidth="2" strokeLinejoin="round" />
      <path d="M22 24 L42 24 L40 42 L24 42 Z" fill="#5eead4" opacity="0.75" />
      <path d="M26 9 Q28 5 26 3" fill="none" stroke="#0d9488" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M36 9 Q38 5 36 3" fill="none" stroke="#0d9488" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

interface ParentChallenge {
  a: number;
  b: number;
  c: number;
  op: "+" | "-";
  answer: number;
}

function makeParentChallenge(): ParentChallenge {
  const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pickTwoDigit = () => {
    let n = randInt(23, 89);
    while (n % 10 === 0) n = randInt(23, 89);
    return n;
  };
  const a = pickTwoDigit();
  const b = pickTwoDigit();
  const c = randInt(12, 49);
  const op: "+" | "-" = Math.random() > 0.4 ? "+" : "-";
  const answer = op === "+" ? a * b + c : a * b - c;
  return { a, b, c, op, answer };
}

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export interface GuardStatus {
  studySeconds: number;
  isResting: boolean;
  restRemainingSec: number;
}

export function AntiAddictionGuard({
  userId,
  onStatusChange,
}: {
  userId: number;
  onStatusChange?: (status: GuardStatus) => void;
}) {
  const storageKey = `happy_academy_guard_v1_${userId}`;
  const lastActivityRef = useRef<number>(Date.now());
  const pendingHeartbeatRef = useRef<number>(0);
  const lastStudySecRef = useRef<number | null>(null);

  const loadInitial = (): GuardStorage => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<GuardStorage>;
        return {
          studySeconds: typeof parsed.studySeconds === "number" ? parsed.studySeconds : 0,
          restUntil: typeof parsed.restUntil === "number" ? parsed.restUntil : 0,
        };
      }
    } catch {
      // Ignore malformed storage
    }
    return { studySeconds: 0, restUntil: 0 };
  };

  const [state, setState] = useState<GuardStorage>(loadInitial);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [showParentGate, setShowParentGate] = useState(false);
  const [challenge, setChallenge] = useState<ParentChallenge>(() => makeParentChallenge());
  const [parentInput, setParentInput] = useState("");
  const [parentError, setParentError] = useState(false);

  // Reset state when switching user
  useEffect(() => {
    const initial = loadInitial();
    setState(initial);
    lastStudySecRef.current = initial.studySeconds;
    pendingHeartbeatRef.current = 0;
    setShowParentGate(false);
    setParentInput("");
    setParentError(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [storageKey, state]);

  // Track user activity to pause timer when away
  useEffect(() => {
    const markActive = () => {
      lastActivityRef.current = Date.now();
    };
    const events = ["pointerdown", "keydown", "touchstart", "scroll"];
    events.forEach((ev) => window.addEventListener(ev, markActive, { passive: true }));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, markActive));
    };
  }, []);

  // 1-second ticker
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);

      setState((prev) => {
        // Currently in mandatory rest
        if (prev.restUntil > 0) {
          if (now >= prev.restUntil) {
            return { studySeconds: 0, restUntil: 0 };
          }
          return prev;
        }

        // Pause study timer if tab hidden or user idle >= 3 min
        if (document.hidden || now - lastActivityRef.current > IDLE_PAUSE_MS) {
          return prev;
        }

        const nextSec = prev.studySeconds + 1;
        if (nextSec >= STUDY_LIMIT_SEC) {
          return {
            studySeconds: STUDY_LIMIT_SEC,
            restUntil: now + REST_LIMIT_SEC * 1000,
          };
        }
        return { ...prev, studySeconds: nextSec };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  // Safely track & flush active study seconds outside setState updater (avoids StrictMode double-counting)
  useEffect(() => {
    if (lastStudySecRef.current === null) {
      lastStudySecRef.current = state.studySeconds;
      return;
    }
    const delta = state.studySeconds - lastStudySecRef.current;
    lastStudySecRef.current = state.studySeconds;
    if (delta > 0) {
      pendingHeartbeatRef.current += delta;
      if (pendingHeartbeatRef.current >= 15) {
        const toSend = pendingHeartbeatRef.current;
        pendingHeartbeatRef.current = 0;
        void api.recordStudyHeartbeat(toSend).catch(() => {});
      }
    }
  }, [state.studySeconds]);

  // Flush remaining seconds when hiding tab or closing page
  useEffect(() => {
    const flushPending = () => {
      if (pendingHeartbeatRef.current > 0) {
        const toSend = pendingHeartbeatRef.current;
        pendingHeartbeatRef.current = 0;
        void api.recordStudyHeartbeat(toSend).catch(() => {});
      }
    };
    const onVis = () => {
      if (document.hidden) flushPending();
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("beforeunload", flushPending);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("beforeunload", flushPending);
    };
  }, []);

  const isResting = state.restUntil > nowMs;
  const restRemainingSec = isResting ? Math.ceil((state.restUntil - nowMs) / 1000) : 0;
  const studyRemainingSec = Math.max(0, STUDY_LIMIT_SEC - state.studySeconds);
  const showWarning = !isResting && studyRemainingSec <= WARN_REMAINING_SEC && studyRemainingSec > 0;

  useEffect(() => {
    onStatusChange?.({
      studySeconds: state.studySeconds,
      isResting,
      restRemainingSec,
    });
  }, [state.studySeconds, isResting, restRemainingSec, onStatusChange]);

  const handleParentUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(parentInput.trim()) === challenge.answer) {
      setState({ studySeconds: 0, restUntil: 0 });
      setShowParentGate(false);
      setParentInput("");
      setParentError(false);
      lastActivityRef.current = Date.now();
    } else {
      setParentError(true);
      setParentInput("");
      setChallenge(makeParentChallenge());
    }
  };

  if (isResting) {
    return (
      <div className="fixed inset-0 z-[100] bg-emerald-950/85 backdrop-blur-md overflow-y-auto p-3 sm:p-4 flex">
        <div className="bg-white rounded-3xl max-w-lg w-full my-auto mx-auto p-4 sm:p-7 text-center shadow-2xl border-4 border-emerald-200 space-y-3 sm:space-y-4">
          <div className="w-11 h-11 sm:w-14 sm:h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <Eye className="w-6 h-6 sm:w-8 sm:h-8" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800">护眼休息时间到啦！</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              已连续学习 20 分钟，请休息 <span className="font-extrabold text-emerald-600">10 分钟</span>
            </p>
          </div>

          <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl py-2.5 sm:py-3.5 px-5">
            <div className="text-[11px] sm:text-xs font-bold text-emerald-700 mb-0.5">距离恢复学习还有</div>
            <div className="text-3xl sm:text-5xl font-black text-emerald-600 tracking-wider font-mono">
              {formatClock(restRemainingSec)}
            </div>
          </div>

          <div className="text-left space-y-1.5 sm:space-y-2">
            <div className="font-extrabold text-xs flex items-center justify-between text-amber-700 px-1">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                护眼小示例（点击听口令）
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
              {EYE_CARE_EXAMPLES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void playSpeech(item.speech, "zh")}
                  className={`flex items-center gap-2 p-2 sm:p-2.5 rounded-2xl border text-left transition-all active:scale-98 ${item.bg}`}
                >
                  <EyeCareExampleSvg kind={item.id} />
                  <div className="min-w-0 flex-1">
                    <div className={`text-xs font-black flex items-center gap-1 ${item.titleCls}`}>
                      <span className="truncate">{item.title}</span>
                      <Volume2 className="w-3 h-3 opacity-70 shrink-0" />
                    </div>
                    <p className="hidden sm:block text-[11px] font-bold text-slate-600 leading-snug mt-0.5">{item.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {!showParentGate ? (
            <button
              type="button"
              onClick={() => {
                setChallenge(makeParentChallenge());
                setParentInput("");
                setParentError(false);
                setShowParentGate(true);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors pt-1"
            >
              <Lock className="w-3.5 h-3.5" />
              家长应急解锁
            </button>
          ) : (
            <form onSubmit={handleParentUnlock} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3 text-left">
              <div className="text-xs font-extrabold text-slate-700 flex items-center justify-between">
                <span>家长验证（请计算结果）</span>
                <button
                  type="button"
                  onClick={() => setShowParentGate(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  取消
                </button>
              </div>
              <div className="text-lg font-black text-slate-800 text-center bg-white py-2 rounded-xl border border-slate-200">
                {challenge.a} × {challenge.b} {challenge.op} {challenge.c} = ?
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  value={parentInput}
                  onChange={(e) => {
                    setParentInput(e.target.value);
                    setParentError(false);
                  }}
                  placeholder="输入计算结果"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-extrabold shrink-0"
                >
                  解锁
                </button>
              </div>
              {parentError && (
                <div className="text-xs font-bold text-rose-500">计算结果不对，已为您更换新题，请重新计算。</div>
              )}
            </form>
          )}
        </div>
      </div>
    );
  }

  if (showWarning) {
    return (
      <div className="fixed top-15 left-1/2 -translate-x-1/2 sm:top-auto sm:left-auto sm:translate-x-0 sm:bottom-4 sm:right-4 z-40 pointer-events-none">
        <div className="bg-amber-500 text-white px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full shadow-lg flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-sm font-extrabold whitespace-nowrap">
          <ShieldAlert className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          护眼提醒：还有 {formatClock(studyRemainingSec)} 休息
        </div>
      </div>
    );
  }

  return null;
}
