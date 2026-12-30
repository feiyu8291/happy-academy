import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Volume2 } from "lucide-react";
import { api } from "../../api";
import type { EnglishWord } from "../../types";
import { playFeedbackTone, playSpeech, playSpeechAndWait, preloadSpeech, stopSpeech } from "../../utils/audio";
import { FlyToSlotOverlay, useFlyToSlot } from "../math/FlyToSlotOverlay";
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

function blankSentence(sentence: string, word: string): string {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`\\b${escaped}s?\\b`, "i");
  if (re.test(sentence)) return sentence.replace(re, "______");
  return `${sentence} (______)`;
}

interface FillRound {
  target: EnglishWord;
  blanked: string;
  options: EnglishWord[];
}

interface Props {
  words: EnglishWord[];
  onStarsUpdated: (stars: number) => void;
}

export function SentenceFillGame({ words, onStarsUpdated }: Props) {
  const [rounds, setRounds] = useState<FillRound[]>([]);
  const [index, setIndex] = useState(0);
  const [trackMap, setTrackMap] = useState<
    Record<number, { status: QuestionTrackStatus; wrongIds: number[]; submitted: boolean }>
  >({});
  const [finished, setFinished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [slotRevealed, setSlotRevealed] = useState(false);
  const blankSlotRef = useRef<HTMLSpanElement | null>(null);
  const { flyState, triggerFly, resetFly } = useFlyToSlot<{ word: string; emoji: string }>();
  const activeRef = useRef(true);
  const navTokenRef = useRef(0);

  const initRounds = () => {
    navTokenRef.current += 1;
    stopSpeech();
    const usable = words.filter((w) => {
      if (!w.example_sentence) return false;
      const escaped = w.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`\\b${escaped}s?\\b`, "i").test(w.example_sentence);
    });
    const pool = usable.length >= 4 ? usable : words;
    if (pool.length < 4) return;
    const picked = shuffle(pool).slice(0, Math.min(10, pool.length));
    const built: FillRound[] = picked.map((target) => {
      const others = shuffle(words.filter((w) => w.id !== target.id)).slice(0, 3);
      return {
        target,
        blanked: blankSentence(target.example_sentence, target.word),
        options: shuffle([target, ...others]),
      };
    });
    setRounds(built);
    setIndex(0);
    setTrackMap({});
    setFinished(false);
    setBusy(false);
    setSlotRevealed(false);
    resetFly();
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

  const cur = rounds[index];
  const curTrack = trackMap[index] || { status: "pending" as QuestionTrackStatus, wrongIds: [], submitted: false };
  const isResolved = curTrack.status === "correct" || curTrack.status === "fixed";

  useEffect(() => {
    setSlotRevealed(false);
    resetFly();
    if (!cur) return;
    void preloadSpeech(cur.target.example_sentence, "en");
    if (!isResolved) {
      void playSpeech(cur.target.example_sentence, "en");
    }
  }, [cur, resetFly]);

  const goTo = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= rounds.length) return;
    navTokenRef.current += 1;
    setBusy(false);
    setSlotRevealed(false);
    resetFly();
    stopSpeech();
    setIndex(nextIdx);
  };

  const handleAnswer = async (opt: EnglishWord, sourceEl?: HTMLElement | null) => {
    if (!cur || isResolved || busy || flyState || curTrack.wrongIds.includes(opt.id)) return;
    setBusy(true);
    const token = navTokenRef.current;
    const ok = opt.id === cur.target.id;
    const nextWrong = ok ? curTrack.wrongIds : [...curTrack.wrongIds, opt.id];
    const nextStatus: QuestionTrackStatus = ok ? (curTrack.wrongIds.length > 0 ? "fixed" : "correct") : "wrong";

    if (ok && sourceEl && blankSlotRef.current) {
      triggerFly({ word: opt.word, emoji: opt.emoji }, sourceEl, blankSlotRef.current, 480, () => {
        if (activeRef.current && navTokenRef.current === token) {
          setSlotRevealed(true);
        }
      });
    }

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
              item_key: `sentfill:${cur.target.word}`,
              question_payload: {
                mode: "sentence_fill",
                prompt: cur.blanked,
                answer: cur.target.word,
                chosen: opt.word,
              },
              is_correct: ok,
            });
            if (activeRef.current) onStarsUpdated(res.stars);
          } catch {
            // Ignore
          }
        })()
      : Promise.resolve();

    await playSpeechAndWait(ok ? cur.target.example_sentence : opt.word, "en");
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
    const score = Object.values(trackMap).filter((t) => t.status === "correct" || t.status === "fixed").length;
    return (
      <div className="bg-white rounded-3xl p-8 max-w-md w-full mx-auto text-center shadow-xl border-4 border-emerald-200 space-y-5">
        <div className="text-7xl">🎯</div>
        <h2 className="text-3xl font-extrabold text-slate-800">语境填空完成！</h2>
        <p className="text-xl text-slate-600">
          答对 <span className="text-emerald-600 font-extrabold">{score}</span> / {rounds.length} 题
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
  const statuses: QuestionTrackStatus[] = rounds.map((_, i) => trackMap[i]?.status || "pending");

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col items-center">
      <div className="w-full max-w-3xl">
        <QuizProgressDots total={rounds.length} currentIndex={index} statuses={statuses} onSelectIndex={goTo} accentColor="emerald" />
      </div>

      <div className="quiz-canvas border-emerald-100 pt-3 sm:pt-11 mt-1.5 sm:mt-3">
        <div className="quiz-canvas-heading flex flex-row items-center justify-between gap-2 bg-emerald-50 border-2 border-emerald-100 rounded-2xl p-2.5 sm:p-4">
          <div className="text-left min-w-0 flex-1">
            <div className="text-sm sm:text-lg font-extrabold text-slate-800">听音补全句子</div>
          </div>
          <button
            type="button"
            onClick={() => void playSpeech(cur.target.example_sentence, "en")}
            className="flex items-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-6 sm:py-3 rounded-xl sm:rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-sm sm:text-base shadow active:scale-95 transition-all shrink-0"
          >
            <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>Listen</span>
          </button>
        </div>

        <FlyToSlotOverlay flyState={flyState} durationMs={480} landedScale={1.08}>
          {(item) => (
            <div className="px-4 py-2 rounded-2xl bg-emerald-500 text-white border-2 border-white shadow-2xl flex items-center gap-2 text-lg sm:text-xl font-extrabold whitespace-nowrap">
              <span>{item.emoji}</span>
              <span>{item.word}</span>
            </div>
          )}
        </FlyToSlotOverlay>
        <QuizSections
          key={index}
          question={(
            <div className="w-full max-w-3xl bg-emerald-50/60 border-2 border-emerald-100 rounded-2xl sm:rounded-3xl px-4 py-3.5 sm:px-6 sm:py-5 flex items-center justify-center gap-3 sm:gap-4">
              <div className="text-4xl sm:text-6xl shrink-0">{cur.target.emoji}</div>
              <div className="text-base sm:text-2xl font-extrabold text-slate-800 leading-relaxed text-left">
                {(() => {
                  const parts = cur.blanked.split("______");
                  const filled = !flyState && (slotRevealed || isResolved);
                  if (parts.length < 2) {
                    return isResolved ? cur.target.example_sentence : cur.blanked;
                  }
                  return (
                    <>
                      {parts[0]}
                      <span
                        ref={blankSlotRef}
                        className={`inline-flex items-center justify-center min-w-[68px] sm:min-w-[76px] px-2.5 sm:px-3 py-0.5 mx-1 rounded-xl border-2 align-baseline transition-all duration-300 ${
                          filled
                            ? "bg-emerald-500 border-emerald-600 text-white shadow-sm"
                            : "bg-white border-dashed border-emerald-400 text-emerald-600"
                        }`}
                      >
                        {filled ? cur.target.word : "____"}
                      </span>
                      {parts.slice(1).join("______")}
                    </>
                  );
                })()}
              </div>
            </div>
          )}
          answer={(
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 w-full max-w-3xl mx-auto">
              {cur.options.map((opt) => {
                const isTarget = opt.id === cur.target.id;
                const isWrongTried = curTrack.wrongIds.includes(opt.id);
                let cls = "bg-white hover:bg-emerald-50 border-emerald-200 border-b-emerald-300 shadow-sm";
                let badge: string | null = null;
                if (isResolved && isTarget) {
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
                    disabled={isResolved || busy || isWrongTried || Boolean(flyState)}
                    onClick={(e) => void handleAnswer(opt, e.currentTarget)}
                    className={`relative p-3 sm:p-5 rounded-2xl border-2 border-b-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3.5 active:scale-95 transition-all ${cls}`}
                  >
                    {badge && (
                      <span className={`absolute top-2 right-2.5 text-base sm:text-lg font-black ${isTarget ? "text-emerald-600" : "text-rose-500"}`}>
                        {badge}
                      </span>
                    )}
                    <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-emerald-50 flex items-center justify-center text-2xl sm:text-4xl shrink-0">
                      {opt.emoji}
                    </div>
                    <div className="min-w-0 w-full sm:flex-1 sm:pr-5">
                      <div className="text-sm sm:text-xl font-extrabold text-slate-800 truncate">{opt.word}</div>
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
