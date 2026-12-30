import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Volume2 } from "lucide-react";
import { api } from "../../api";
import type { EnglishWord } from "../../types";
import { playFeedbackTone, playSpeech, preloadSpeech, stopSpeech } from "../../utils/audio";
import { QuizSections } from "../QuizSections";
import { QuizProgressDots, type QuestionTrackStatus } from "../QuizProgressDots";

const PAIR_COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ec4899"];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface MatchRound {
  left: EnglishWord[];
  right: EnglishWord[];
}

interface LineCoord {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
}

interface Props {
  words: EnglishWord[];
  onStarsUpdated: (stars: number) => void;
}

export function WordMatchGame({ words, onStarsUpdated }: Props) {
  const [rounds, setRounds] = useState<MatchRound[]>([]);
  const [index, setIndex] = useState(0);
  const [trackMap, setTrackMap] = useState<
    Record<number, { status: QuestionTrackStatus; matchedIds: number[]; hadWrong: boolean; submitted: boolean }>
  >({});
  const [selectedLeft, setSelectedLeft] = useState<EnglishWord | null>(null);
  const [wrongFlash, setWrongFlash] = useState<{ leftId: number; rightId: number } | null>(null);
  const [lineCoords, setLineCoords] = useState<LineCoord[]>([]);
  const [finished, setFinished] = useState(false);

  const activeRef = useRef(true);
  const navTokenRef = useRef(0);
  const boardRef = useRef<HTMLDivElement>(null);
  const leftRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const rightRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  const initRounds = () => {
    navTokenRef.current += 1;
    stopSpeech();
    if (words.length < 4) return;
    const pool = shuffle(words);
    const totalRounds = Math.min(5, Math.max(1, Math.floor(pool.length / 4)));
    const built: MatchRound[] = [];
    for (let i = 0; i < totalRounds; i++) {
      const group = pool.slice(i * 4, i * 4 + 4);
      if (group.length === 4) {
        built.push({ left: shuffle(group), right: shuffle(group) });
      }
    }
    setRounds(built);
    setIndex(0);
    setTrackMap({});
    setSelectedLeft(null);
    setWrongFlash(null);
    setLineCoords([]);
    setFinished(false);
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
  const curTrack = trackMap[index] || {
    status: "pending" as QuestionTrackStatus,
    matchedIds: [],
    hadWrong: false,
    submitted: false,
  };

  const recomputeLines = useCallback(() => {
    const board = boardRef.current;
    if (!board || !cur) {
      setLineCoords([]);
      return;
    }
    const bRect = board.getBoundingClientRect();
    const coords: LineCoord[] = [];
    curTrack.matchedIds.forEach((wordId, pairIdx) => {
      const lEl = leftRefs.current[wordId];
      const rEl = rightRefs.current[wordId];
      if (!lEl || !rEl) return;
      const lRect = lEl.getBoundingClientRect();
      const rRect = rEl.getBoundingClientRect();
      coords.push({
        x1: lRect.right - bRect.left,
        y1: lRect.top + lRect.height / 2 - bRect.top,
        x2: rRect.left - bRect.left,
        y2: rRect.top + rRect.height / 2 - bRect.top,
        color: PAIR_COLORS[pairIdx % PAIR_COLORS.length],
      });
    });
    setLineCoords(coords);
  }, [cur, curTrack.matchedIds]);

  useEffect(() => {
    if (!cur) return;
    cur.left.forEach((w) => {
      void preloadSpeech(w.word, "en");
    });
  }, [cur]);

  useEffect(() => {
    const raf = requestAnimationFrame(recomputeLines);
    window.addEventListener("resize", recomputeLines);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", recomputeLines);
    };
  }, [recomputeLines, index, finished]);

  const goTo = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= rounds.length) return;
    navTokenRef.current += 1;
    setSelectedLeft(null);
    setWrongFlash(null);
    stopSpeech();
    setIndex(nextIdx);
  };

  const handleLeftClick = (w: EnglishWord) => {
    if (curTrack.matchedIds.includes(w.id)) return;
    setSelectedLeft(w);
    void playSpeech(w.word, "en");
  };

  const handleRightClick = async (rightWord: EnglishWord) => {
    if (!cur || !selectedLeft || curTrack.matchedIds.includes(rightWord.id)) return;
    const token = navTokenRef.current;

    if (selectedLeft.id === rightWord.id) {
      playFeedbackTone(true);
      const nextMatched = [...curTrack.matchedIds, rightWord.id];
      const allDone = nextMatched.length === cur.left.length;
      const nextStatus: QuestionTrackStatus = allDone
        ? curTrack.hadWrong
          ? "fixed"
          : "correct"
        : curTrack.status;

      setTrackMap((prev) => ({
        ...prev,
        [index]: {
          ...curTrack,
          status: nextStatus,
          matchedIds: nextMatched,
          submitted: allDone ? true : curTrack.submitted,
        },
      }));
      setSelectedLeft(null);

      if (allDone && !curTrack.submitted) {
        try {
          const res = await api.submitEnglish({
            level_code: rightWord.level_code,
            item_key: `match:${cur.left.map((x) => x.word).join(",")}`,
            question_payload: {
              mode: "word_match",
              prompt: cur.left.map((x) => x.word).join(" / "),
              answer: "matched_4",
            },
            is_correct: !curTrack.hadWrong,
          });
          if (activeRef.current) onStarsUpdated(res.stars);
        } catch {
          // Ignore
        }
      }

      if (allDone) {
        setTimeout(() => {
          if (!activeRef.current || navTokenRef.current !== token) return;
          if (index + 1 < rounds.length) setIndex((i) => i + 1);
          else setFinished(true);
        }, 900);
      }
    } else {
      playFeedbackTone(false);
      setWrongFlash({ leftId: selectedLeft.id, rightId: rightWord.id });
      setTrackMap((prev) => ({
        ...prev,
        [index]: {
          ...curTrack,
          status: "wrong",
          hadWrong: true,
        },
      }));
      setTimeout(() => {
        if (!activeRef.current || navTokenRef.current !== token) return;
        setWrongFlash(null);
        setSelectedLeft(null);
      }, 550);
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
        <div className="text-7xl">🔗</div>
        <h2 className="text-3xl font-extrabold text-slate-800">趣味连线完成！</h2>
        <p className="text-xl text-slate-600">
          完成 <span className="text-emerald-600 font-extrabold">{score}</span> / {rounds.length} 组连线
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
        <div className="quiz-canvas-heading flex items-center justify-between gap-2 bg-emerald-50 border-2 border-emerald-100 rounded-2xl p-2.5 sm:p-4">
          <div className="text-sm sm:text-lg font-extrabold text-slate-800">单词图案连线</div>
        </div>

        <QuizSections
          key={index}
          question={(
            <>

              <div ref={boardRef} className="relative w-full max-w-3xl grid grid-cols-2 gap-6 sm:gap-16 items-center">
                <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
                  {lineCoords.map((ln, idx) => {
                    const midX = (ln.x1 + ln.x2) / 2;
                    const d = `M ${ln.x1} ${ln.y1} C ${midX} ${ln.y1}, ${midX} ${ln.y2}, ${ln.x2} ${ln.y2}`;
                    return (
                      <g key={idx}>
                        <path d={d} fill="none" stroke={ln.color} strokeWidth="4" strokeLinecap="round" />
                        <circle cx={ln.x1} cy={ln.y1} r="4.5" fill={ln.color} />
                        <circle cx={ln.x2} cy={ln.y2} r="4.5" fill={ln.color} />
                      </g>
                    );
                  })}
                </svg>

                <div className="relative z-20 space-y-3">
                  {cur.left.map((w) => {
                    const pairIdx = curTrack.matchedIds.indexOf(w.id);
                    const isMatched = pairIdx !== -1;
                    const pairColor = isMatched ? PAIR_COLORS[pairIdx % PAIR_COLORS.length] : undefined;
                    const isSel = selectedLeft?.id === w.id;
                    const isWrong = wrongFlash?.leftId === w.id;
                    return (
                      <button
                        key={w.id}
                        ref={(el) => {
                          leftRefs.current[w.id] = el;
                        }}
                        type="button"
                        disabled={isMatched}
                        onClick={() => handleLeftClick(w)}
                        style={isMatched ? { borderColor: pairColor, boxShadow: `0 0 0 2px ${pairColor}33` } : undefined}
                        className={`relative w-full py-3.5 px-4 rounded-2xl border-2 font-extrabold text-base sm:text-lg flex items-center justify-between transition-all ${
                          isMatched
                            ? "bg-white text-slate-800"
                            : isWrong
                              ? "bg-rose-100 border-rose-400 text-rose-700"
                              : isSel
                                ? "bg-amber-100 border-amber-400 text-slate-900 ring-2 ring-amber-200 scale-[1.02]"
                                : "bg-slate-50 hover:bg-emerald-50 border-slate-200 text-slate-800"
                        }`}
                      >
                        <span className="truncate">{w.word}</span>
                        {isMatched ? (
                          <span
                            style={{ backgroundColor: pairColor }}
                            className="w-6 h-6 rounded-full text-white text-xs font-extrabold flex items-center justify-center shrink-0"
                          >
                            {pairIdx + 1}
                          </span>
                        ) : (
                          <Volume2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="relative z-20 space-y-3">
                  {cur.right.map((w) => {
                    const pairIdx = curTrack.matchedIds.indexOf(w.id);
                    const isMatched = pairIdx !== -1;
                    const pairColor = isMatched ? PAIR_COLORS[pairIdx % PAIR_COLORS.length] : undefined;
                    const isWrong = wrongFlash?.rightId === w.id;
                    return (
                      <button
                        key={w.id}
                        ref={(el) => {
                          rightRefs.current[w.id] = el;
                        }}
                        type="button"
                        disabled={isMatched || !selectedLeft}
                        onClick={() => void handleRightClick(w)}
                        style={isMatched ? { borderColor: pairColor, boxShadow: `0 0 0 2px ${pairColor}33` } : undefined}
                        className={`relative w-full py-3 px-4 rounded-2xl border-2 font-bold text-sm sm:text-base flex items-center justify-between gap-2 transition-all ${
                          isMatched
                            ? "bg-white text-slate-800"
                            : isWrong
                              ? "bg-rose-100 border-rose-400 text-rose-700"
                              : selectedLeft
                                ? "bg-white hover:bg-amber-50 border-emerald-300 text-slate-800 cursor-pointer active:scale-95"
                                : "bg-white border-slate-200 text-slate-600"
                        }`}
                      >
                        {isMatched && (
                          <span
                            style={{ backgroundColor: pairColor }}
                            className="w-6 h-6 rounded-full text-white text-xs font-extrabold flex items-center justify-center shrink-0"
                          >
                            {pairIdx + 1}
                          </span>
                        )}
                        <span className="flex items-center justify-center gap-2 flex-1">
                          <span className="text-2xl">{w.emoji}</span>
                          <span>{w.meaning_zh}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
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
            上一组
          </button>
          <span className="text-xs sm:text-sm font-bold text-slate-500">
            第 {index + 1} / {rounds.length} 组
          </span>
          {index + 1 < rounds.length ? (
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              className="flex items-center gap-1 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs sm:text-sm active:scale-95"
            >
              下一组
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
