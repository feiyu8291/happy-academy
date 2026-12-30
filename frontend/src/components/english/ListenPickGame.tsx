import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Volume2 } from "lucide-react";
import { api } from "../../api";
import type { EnglishWord } from "../../types";
import { playFeedbackTone, playSpeech, playSpeechAndWait, preloadSpeech, stopSpeech } from "../../utils/audio";
import { QuizSections } from "../QuizSections";
import { QuizProgressDots, type QuestionTrackStatus } from "../QuizProgressDots";

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface RoundItem {
  target: EnglishWord;
  options: EnglishWord[];
}

interface Props {
  words: EnglishWord[];
  onStarsUpdated: (stars: number) => void;
  onFinished?: (score: number, total: number) => void;
}

export function ListenPickGame({ words, onStarsUpdated, onFinished }: Props) {
  const [rounds, setRounds] = useState<RoundItem[]>([]);
  const [index, setIndex] = useState(0);
  const [trackMap, setTrackMap] = useState<
    Record<number, { status: QuestionTrackStatus; wrongIds: number[]; submitted: boolean }>
  >({});
  const [finished, setFinished] = useState(false);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const activeRef = useRef(true);
  const navTokenRef = useRef(0);

  const initRounds = () => {
    navTokenRef.current += 1;
    stopSpeech();
    if (words.length < 4) return;
    const pool = shuffle(words);
    const total = Math.min(10, pool.length);
    const built: RoundItem[] = [];
    for (let i = 0; i < total; i++) {
      const target = pool[i];
      const others = shuffle(pool.filter((w) => w.id !== target.id)).slice(0, 3);
      built.push({ target, options: shuffle([target, ...others]) });
    }
    setRounds(built);
    setIndex(0);
    setTrackMap({});
    setFinished(false);
    setBusy(false);
  };

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
      navTokenRef.current += 1;
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    initRounds();
  }, [words]);

  useEffect(() => {
    if (finished && rounds.length > 0 && onFinished) {
      const score = Object.values(trackMap).filter((t) => t.status === "correct" || t.status === "fixed").length;
      onFinished(score, rounds.length);
    }
  }, [finished]);

  const cur = rounds[index];
  const curTrack = trackMap[index] || { status: "pending" as QuestionTrackStatus, wrongIds: [], submitted: false };
  const isResolved = curTrack.status === "correct" || curTrack.status === "fixed";

  useEffect(() => {
    if (!cur) return;
    void preloadSpeech(cur.target.word, "en");
    if (!isResolved) {
      void playSpeech(cur.target.word, "en");
    }
  }, [cur]);

  const goTo = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= rounds.length) return;
    navTokenRef.current += 1;
    setBusy(false);
    stopSpeech();
    setIndex(nextIdx);
  };

  const handleListen = async () => {
    if (!cur || listening) return;
    setListening(true);
    try {
      await playSpeech(cur.target.word, "en");
    } finally {
      setTimeout(() => {
        if (activeRef.current) setListening(false);
      }, 350);
    }
  };

  const handleAnswer = async (chosen: EnglishWord) => {
    if (!cur || isResolved || busy || curTrack.wrongIds.includes(chosen.id)) return;
    setBusy(true);
    const token = navTokenRef.current;
    const ok = chosen.id === cur.target.id;
    const nextWrong = ok ? curTrack.wrongIds : [...curTrack.wrongIds, chosen.id];
    const nextStatus: QuestionTrackStatus = ok ? (curTrack.wrongIds.length > 0 ? "fixed" : "correct") : "wrong";

    setTrackMap((prev) => ({
      ...prev,
      [index]: { status: nextStatus, wrongIds: nextWrong, submitted: true },
    }));
    playFeedbackTone(ok);

    const submitPromise = !curTrack.submitted
      ? (async () => {
          try {
            const res = await api.submitEnglish({
              level_code: cur.target.level_code,
              item_key: `listen:${cur.target.word}`,
              question_payload: {
                mode: "listen_pick",
                prompt: cur.target.word,
                answer: cur.target.word,
                emoji: cur.target.emoji,
                chosen: chosen.word,
              },
              is_correct: ok,
            });
            if (activeRef.current) onStarsUpdated(res.stars);
          } catch {
            // Ignore
          }
        })()
      : Promise.resolve();

    await playSpeechAndWait(chosen.word, "en");
    await submitPromise;
    if (!activeRef.current || navTokenRef.current !== token) return;

    setBusy(false);
    if (ok) {
      await new Promise((r) => setTimeout(r, 350));
      if (!activeRef.current || navTokenRef.current !== token) return;
      if (index + 1 < rounds.length) setIndex((i) => i + 1);
      else setFinished(true);
    }
  };

  if (rounds.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-8 text-center text-slate-500 font-bold">
        当前词库不足 4 个词，请切换其他等级。
      </div>
    );
  }

  if (finished) {
    const firstPassCount = Object.values(trackMap).filter((t) => t.status === "correct" || t.status === "fixed").length;
    return (
      <div className="bg-white rounded-3xl p-8 max-w-md w-full mx-auto text-center shadow-xl border-4 border-emerald-200 space-y-5">
        <div className="text-7xl">🎉</div>
        <h2 className="text-2xl font-extrabold text-slate-800">本轮听音选图完成！</h2>
        <p className="text-lg text-slate-600">
          完成 <span className="text-emerald-600 font-extrabold">{firstPassCount}</span> / {rounds.length} 题
        </p>
        <button
          type="button"
          onClick={initRounds}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold shadow"
        >
          <RotateCcw className="w-5 h-5" />
          再来一轮
        </button>
      </div>
    );
  }

  if (!cur) return null;

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col items-center">
      <div className="w-full max-w-3xl">
        <QuizProgressDots
          total={rounds.length}
          currentIndex={index}
          statuses={rounds.map((_, idx) => trackMap[idx]?.status || "pending")}
          onSelectIndex={goTo}
          accentColor="emerald"
        />
      </div>

      <div className="quiz-canvas border-emerald-100 pt-3 sm:pt-11 mt-1.5 sm:mt-3">
        <div className="quiz-canvas-heading flex flex-row items-center justify-between gap-2 bg-emerald-50 border-2 border-emerald-100 rounded-2xl p-2.5 sm:p-4">
          <div className="text-left min-w-0 flex-1">
            <div className="text-sm sm:text-lg font-extrabold text-slate-800">听音选图案</div>
          </div>

          <button
            type="button"
            disabled={listening}
            onClick={() => void handleListen()}
            className={`flex items-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-6 sm:py-3 rounded-xl sm:rounded-2xl font-extrabold text-sm sm:text-base shadow active:scale-95 transition-all shrink-0 ${
              listening ? "bg-emerald-400 text-white animate-pulse" : "bg-emerald-500 hover:bg-emerald-600 text-white"
            }`}
          >
            <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>{listening ? "Playing..." : "Listen"}</span>
          </button>
        </div>

        <QuizSections
          key={index}
          question={(
            <div className="grid grid-cols-2 gap-2.5 sm:gap-5 w-full max-w-4xl mx-auto">
              {cur.options.map((opt) => {
                const isAns = opt.id === cur.target.id;
                const isWrongTried = curTrack.wrongIds.includes(opt.id);
                let cls = "bg-white hover:bg-emerald-50 border-emerald-200 border-b-emerald-300 shadow-sm";
                let badge: string | null = null;
                if (isResolved && isAns) {
                  cls = "bg-emerald-50 border-emerald-500 ring-4 ring-emerald-200";
                  badge = "✓";
                } else if (isWrongTried) {
                  cls = "bg-rose-50 border-rose-400 ring-2 ring-rose-200 opacity-85";
                  badge = "✕";
                } else if (isResolved) {
                  cls = "bg-slate-50 border-slate-200 opacity-60";
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isResolved || busy || isWrongTried}
                    onClick={() => void handleAnswer(opt)}
                    className={`relative p-3 sm:p-6 rounded-2xl border-2 border-b-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-2 sm:gap-4 active:scale-95 transition-all ${cls}`}
                  >
                    {badge && (
                      <span className={`absolute top-2 right-2.5 text-base sm:text-lg font-black ${isAns ? "text-emerald-600" : "text-rose-500"}`}>
                        {badge}
                      </span>
                    )}
                    <div className="w-12 h-12 sm:w-20 sm:h-20 rounded-xl sm:rounded-2xl bg-emerald-50 flex items-center justify-center text-3xl sm:text-5xl shrink-0">
                      {opt.emoji}
                    </div>
                    <div className="min-w-0 w-full sm:flex-1 sm:pr-5">
                      <div className="text-base sm:text-2xl font-extrabold text-slate-800 leading-tight truncate">{opt.word}</div>
                      {opt.ipa && <div className="text-[11px] sm:text-sm font-mono font-bold text-slate-400 mt-0.5 sm:mt-1 truncate">{opt.ipa}</div>}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        />

        <div className="quiz-canvas-footer">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => goTo(index - 1)}
            className="flex items-center gap-1 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm disabled:opacity-40 active:scale-95"
          >
            <ChevronLeft className="w-4 h-4" />
            上一题
          </button>
          <span className="text-xs sm:text-sm font-bold text-slate-500">
            第 {index + 1} / {rounds.length} 题
          </span>
          {index + 1 < rounds.length ? (
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              className="flex items-center gap-1 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs sm:text-sm active:scale-95"
            >
              下一题
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setFinished(true)}
              className="flex items-center gap-1 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold text-xs sm:text-sm active:scale-95"
            >
              完成本组
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
