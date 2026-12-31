import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CheckCircle2, RotateCcw } from "lucide-react";
import type { MathQuestion } from "../../types";
import { playFeedbackTone, playSpeech } from "../../utils/audio";
import { FlyToSlotOverlay, useFlyToSlot } from "./FlyToSlotOverlay";
import { MoneyShopGame } from "./MoneyShopGame";

interface Props {
  question: MathQuestion;
  feedback: "correct" | "wrong" | null;
  selectedOption?: number | string | null;
  wrongAttempts?: (number | string)[];
  onAnswer: (chosen: number | string) => void;
}

const K123_MODES = new Set([
  "count_match",
  "feed_animal",
  "one_to_one",
  "compare_count",
  "number_pattern",
]);

const K123_OWN_ANSWER_MODES = new Set([
  "compare_count",
  "one_to_one",
  "number_pattern",
  "money_shop",
]);

export function isK123Mode(mode?: string): boolean {
  return Boolean(mode && K123_MODES.has(mode));
}

export function hasK123OwnAnswer(q: { mode?: string }): boolean {
  return Boolean(q.mode && K123_OWN_ANSWER_MODES.has(q.mode));
}

export function K123Games({ question, feedback, selectedOption, wrongAttempts, onAnswer }: Props) {
  const [countedIndices, setCountedIndices] = useState<number[]>([]);
  const [fedCount, setFedCount] = useState(0);
  const [selectedTopIdx, setSelectedTopIdx] = useState<number | null>(null);
  const [pairedPairs, setPairedPairs] = useState<[number, number][]>([]);
  const [pairBurstKey, setPairBurstKey] = useState(0);
  const [showPairBurst, setShowPairBurst] = useState(false);

  // Shape find state
  const [foundIds, setFoundIds] = useState<number[]>([]);
  const [wrongShapeIds, setWrongShapeIds] = useState<number[]>([]);

  // Drag sort state
  const [sortedMap, setSortedMap] = useState<Record<number, string>>({});
  const [selectedSortId, setSelectedSortId] = useState<number | null>(null);
  const [wrongSortBasket, setWrongSortBasket] = useState<string | null>(null);
  const [dragSort, setDragSort] = useState<{
    itemId: number;
    label: string;
    emoji?: string;
    shape?: string;
    color?: string;
    startX: number;
    startY: number;
    x: number;
    y: number;
    moved: boolean;
    hoverCat: string | null;
  } | null>(null);
  const sortBasketRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Number pattern fly-in state
  const patternSlotRef = useRef<HTMLDivElement | null>(null);
  const [patternSlotRevealed, setPatternSlotRevealed] = useState(false);
  const {
    flyState: patternFlyState,
    triggerFly: triggerPatternFly,
    resetFly: resetPatternFly,
  } = useFlyToSlot<string>();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const topRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const bottomRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [lineCoords, setLineCoords] = useState<{ x1: number; y1: number; x2: number; y2: number; color: string }[]>([]);

  const PAIR_COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ec4899", "#8b5cf6", "#06b6d4", "#ef4444"];

  const recomputeLines = () => {
    const box = containerRef.current;
    if (!box) return;
    const boxRect = box.getBoundingClientRect();
    const next: { x1: number; y1: number; x2: number; y2: number; color: string }[] = [];
    pairedPairs.forEach(([t, b], idx) => {
      const tEl = topRefs.current[t];
      const bEl = bottomRefs.current[b];
      if (!tEl || !bEl) return;
      const tRect = tEl.getBoundingClientRect();
      const bRect = bEl.getBoundingClientRect();
      next.push({
        x1: tRect.left - boxRect.left + tRect.width / 2,
        y1: tRect.bottom - boxRect.top,
        x2: bRect.left - boxRect.left + bRect.width / 2,
        y2: bRect.top - boxRect.top,
        color: PAIR_COLORS[idx % PAIR_COLORS.length],
      });
    });
    setLineCoords(next);
  };

  useLayoutEffect(() => {
    if (question.mode !== "one_to_one") return;
    recomputeLines();
  }, [pairedPairs, question.item_key, question.mode]);

  useEffect(() => {
    setCountedIndices([]);
    setFedCount(0);
    setSelectedTopIdx(null);
    setPairedPairs([]);
    setShowPairBurst(false);
    setFoundIds([]);
    setWrongShapeIds([]);
    setSortedMap({});
    setSelectedSortId(null);
    setWrongSortBasket(null);
    setDragSort(null);
    setPatternSlotRevealed(false);
    resetPatternFly();
  }, [question, resetPatternFly]);

  useEffect(() => {
    if (!dragSort || question.mode !== "drag_sort" || !question.sort_board) return;
    const { cat_a, cat_b, items } = question.sort_board;
    const hitBasket = (cx: number, cy: number): string | null => {
      for (const c of [cat_a, cat_b]) {
        const el = sortBasketRefs.current[c];
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom) return c;
      }
      return null;
    };
    const placeItem = (itemId: number, targetCat: string) => {
      const it = items.find((x) => x.id === itemId);
      if (!it || sortedMap[itemId]) return;
      if (it.category === targetCat) {
        playFeedbackTone(true);
        const nextMap = { ...sortedMap, [itemId]: targetCat };
        setSortedMap(nextMap);
        setSelectedSortId(null);
        if (Object.keys(nextMap).length === items.length) {
          onAnswer("sorted_all");
        }
      } else {
        playFeedbackTone(false);
        setWrongSortBasket(targetCat);
        setTimeout(() => setWrongSortBasket(null), 500);
      }
    };
    const onMove = (e: PointerEvent) => {
      const moved = dragSort.moved || Math.hypot(e.clientX - dragSort.startX, e.clientY - dragSort.startY) > 8;
      const hoverCat = moved ? hitBasket(e.clientX, e.clientY) : null;
      setDragSort((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY, moved, hoverCat } : null));
    };
    const onUp = (e: PointerEvent) => {
      const moved = dragSort.moved || Math.hypot(e.clientX - dragSort.startX, e.clientY - dragSort.startY) > 8;
      const dropped = moved ? hitBasket(e.clientX, e.clientY) : null;
      const id = dragSort.itemId;
      setDragSort(null);
      if (dropped) {
        placeItem(id, dropped);
      } else if (!moved) {
        setSelectedSortId((prev) => (prev === id ? null : id));
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [dragSort, question, sortedMap, onAnswer]);

  useEffect(() => {
    if (question.mode !== "one_to_one") return;
    window.addEventListener("resize", recomputeLines);
    return () => window.removeEventListener("resize", recomputeLines);
  }, [pairedPairs, question.mode]);

  const handleCountTap = (itemIdx: number) => {
    if (countedIndices.includes(itemIdx)) return;
    const next = [...countedIndices, itemIdx];
    setCountedIndices(next);
    void playSpeech(String(next.length), "zh");
  };

  const handlePairBottom = (bottomIdx: number) => {
    if (selectedTopIdx === null) return;
    if (pairedPairs.some(([t, b]) => t === selectedTopIdx || b === bottomIdx)) return;
    setPairedPairs([...pairedPairs, [selectedTopIdx, bottomIdx]]);
    setSelectedTopIdx(null);
    setPairBurstKey((k) => k + 1);
    setShowPairBurst(true);
    window.setTimeout(() => setShowPairBurst(false), 550);
    playFeedbackTone(true);
  };

  if (question.mode === "count_match") {
    return (
      <div className="flex flex-wrap justify-center gap-2.5 sm:gap-4 mb-2 sm:mb-6 max-w-xl">
        {Array.from({ length: question.count || 0 }).map((_, idx) => {
          const order = countedIndices.indexOf(idx);
          const tapped = order !== -1;
          return (
            <button
              key={idx}
              onClick={() => handleCountTap(idx)}
              className={`relative w-14 h-14 sm:w-20 sm:h-20 rounded-2xl text-3xl sm:text-5xl flex items-center justify-center transition-all active:scale-90 ${
                tapped ? "bg-amber-200 ring-4 ring-amber-400 scale-105" : "bg-sky-50 border-2 border-sky-200"
              }`}
            >
              {question.emoji}
              {tapped && (
                <span className="absolute -top-2 -right-2 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-rose-500 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center shadow">
                  {order + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  const MAX_FEED = 15;

  if (question.mode === "feed_animal") {
    const targetCount = Number(question.answer) || 0;
    const showSlotHints = question.level_code === "K1" && targetCount > 0;
    const totalRenderCount = showSlotHints ? Math.max(targetCount, fedCount) : fedCount;
    const compactTray = totalRenderCount > 6;

    return (
      <div className="flex flex-col items-center w-full mb-2 sm:mb-4">
        <div className="w-full max-w-md flex items-center justify-center gap-3 sm:gap-6 mb-4 sm:mb-6 px-1">
          <div className="text-5xl sm:text-7xl shrink-0">{question.animal_emoji}</div>
          <div className="bg-amber-50 border-3 sm:border-4 border-amber-200 rounded-2xl sm:rounded-3xl px-3 sm:px-4 py-2 flex-1 min-w-0 max-w-[16rem] sm:max-w-[18rem] h-28 sm:h-32 overflow-hidden flex flex-wrap gap-1.5 sm:gap-2 items-center justify-center content-center">
            {Array.from({ length: totalRenderCount }).map((_, i) => {
              const isFilled = i < fedCount;
              const sizeCls = compactTray ? "w-7 h-7 sm:w-8 sm:h-8 text-xl sm:text-2xl" : "w-9 h-9 sm:w-11 sm:h-11 text-2xl sm:text-3xl";
              if (isFilled) {
                return (
                  <span
                    key={i}
                    className={`${sizeCls} flex items-center justify-center leading-none`}
                  >
                    {question.food_emoji}
                  </span>
                );
              }
              return (
                <span
                  key={i}
                  className={`${sizeCls} rounded-xl border-2 border-dashed border-amber-300/80 bg-white/40 flex items-center justify-center leading-none`}
                >
                  <span className="opacity-20 grayscale select-none">{question.food_emoji}</span>
                </span>
              );
            })}
          </div>
        </div>
        <div className="text-xl font-bold text-slate-700 mb-4">
          盘里有 {fedCount} 个 {fedCount >= MAX_FEED && <span className="text-xs text-amber-600">（最多 {MAX_FEED} 个）</span>}
        </div>
        <div className="flex flex-nowrap items-center justify-center gap-2 sm:gap-3 w-full max-w-sm sm:max-w-lg mx-auto">
          <button
            disabled={feedback !== null}
            onClick={() => setFedCount(0)}
            className="shrink-0 px-3 sm:px-5 py-3 sm:py-4 rounded-xl sm:rounded-2xl bg-slate-100 text-slate-500 font-bold text-sm sm:text-lg active:scale-95 whitespace-nowrap"
          >
            清空
          </button>
          <button
            disabled={feedback !== null || fedCount >= MAX_FEED}
            onClick={() => {
              const next = fedCount + 1;
              setFedCount(next);
              void playSpeech(String(next), "zh");
            }}
            className="flex-1 px-2.5 sm:px-6 py-3 sm:py-4 rounded-xl sm:rounded-2xl bg-amber-400 text-slate-900 font-extrabold text-sm sm:text-lg shadow active:scale-95 disabled:opacity-50 whitespace-nowrap flex items-center justify-center gap-1.5"
          >
            <span className="text-lg sm:text-2xl leading-none">{question.food_emoji}</span>
            <span>投喂+1</span>
          </button>
          <button
            disabled={feedback !== null}
            onClick={() => onAnswer(fedCount)}
            className="flex-1 px-3 sm:px-6 py-3 sm:py-4 rounded-xl sm:rounded-2xl bg-emerald-500 text-white font-extrabold text-base sm:text-xl shadow active:scale-95 whitespace-nowrap flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
            好了
          </button>
        </div>
      </div>
    );
  }

  if (question.mode === "one_to_one" && question.group_a && question.group_b) {
    const groupA = question.group_a;
    const groupB = question.group_b;
    const maxPairs = Math.min(groupA.count, groupB.count);
    const pairingComplete = pairedPairs.length >= maxPairs;
    const leftExtra = Math.max(0, groupA.count - pairedPairs.length);
    const rightExtra = Math.max(0, groupB.count - pairedPairs.length);
    const answerOpts =
      question.options && question.options.length > 0
        ? question.options
        : [`${groupA.name}多`, "一样多", `${groupB.name}多`];
    const isRetryMode = wrongAttempts !== undefined;
    const isDone = isRetryMode ? feedback === "correct" : feedback !== null;

    return (
      <div ref={containerRef} className="w-full max-w-4xl space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 sm:p-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span
              className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                pairingComplete
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-white text-slate-600 border border-slate-200"
              }`}
            >
              {pairingComplete
                ? "✨ 配对完成！选出正确答案吧"
                : `已配 ${pairedPairs.length} / ${maxPairs} 对`}
            </span>
            {pairedPairs.length > 0 && !isDone && (
              <button
                type="button"
                onClick={() => {
                  setPairedPairs([]);
                  setSelectedTopIdx(null);
                  setShowPairBurst(false);
                }}
                className="text-xs font-bold text-slate-500 hover:text-slate-700 flex items-center gap-1 shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" /> 重置
              </button>
            )}
          </div>

          <div className="relative grid grid-cols-2 gap-3 sm:gap-5 items-start">
            {showPairBurst && (
              <div
                key={pairBurstKey}
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20"
                style={{ animation: "puzzle-pop-in 450ms cubic-bezier(0.22, 1, 0.36, 1) forwards" }}
              >
                <div className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-50 via-yellow-50 to-emerald-50 border-2 border-amber-400 shadow-lg flex items-center gap-1.5 text-lg font-black whitespace-nowrap">
                  <span>{groupA.emoji}</span>
                  <span className="text-sm text-amber-500">✨</span>
                  <span>{groupB.emoji}</span>
                </div>
              </div>
            )}
            <div
              className={`rounded-2xl p-2.5 sm:p-3 border transition-all ${
                pairingComplete && leftExtra > 0
                  ? "bg-amber-50/90 border-amber-400 ring-2 ring-amber-200"
                  : "bg-white/80 border-slate-200/80"
              }`}
            >
              <div className="text-xs font-extrabold text-slate-600 text-center mb-2">
                {groupA.name}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 justify-items-center">
                {Array.from({ length: groupA.count }).map((_, i) => {
                  const pairIdx = pairedPairs.findIndex(([t]) => t === i);
                  const isPaired = pairIdx !== -1;
                  const isSelected = selectedTopIdx === i;
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={isPaired || isDone}
                      onClick={() => !isPaired && setSelectedTopIdx(i)}
                      className={`relative w-12 h-12 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl text-2xl sm:text-3xl flex items-center justify-center transition-all duration-300 ${
                        isPaired
                          ? "opacity-0 scale-0 pointer-events-none"
                          : pairingComplete && leftExtra > 0
                            ? "bg-amber-100 border-2 border-amber-500 ring-2 ring-amber-300 shadow-sm animate-bounce"
                            : isSelected
                              ? "bg-amber-100 border-2 border-amber-400 ring-4 ring-amber-200 scale-105"
                              : "bg-white border-2 border-slate-200 hover:border-amber-300 shadow-xs active:scale-95"
                      }`}
                    >
                      {groupA.emoji}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className={`rounded-2xl p-2.5 sm:p-3 border transition-all ${
                pairingComplete && rightExtra > 0
                  ? "bg-amber-50/90 border-amber-400 ring-2 ring-amber-200"
                  : "bg-white/80 border-slate-200/80"
              }`}
            >
              <div className="text-xs font-extrabold text-slate-600 text-center mb-2">
                {groupB.name}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 justify-items-center">
                {Array.from({ length: groupB.count }).map((_, i) => {
                  const pairIdx = pairedPairs.findIndex(([, b]) => b === i);
                  const isPaired = pairIdx !== -1;
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={isPaired || isDone}
                      onClick={() => handlePairBottom(i)}
                      className={`relative w-12 h-12 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl text-2xl sm:text-3xl flex items-center justify-center transition-all duration-300 ${
                        isPaired
                          ? "opacity-0 scale-0 pointer-events-none"
                          : pairingComplete && rightExtra > 0
                            ? "bg-amber-100 border-2 border-amber-500 ring-2 ring-amber-300 shadow-sm animate-bounce"
                            : selectedTopIdx !== null
                              ? "bg-sky-50 border-2 border-sky-400 animate-pulse active:scale-95"
                              : "bg-white border-2 border-slate-200 shadow-xs"
                      }`}
                    >
                      {groupB.emoji}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-center gap-1.5 min-h-[26px]">
            {pairedPairs.length === 0 ? (
              <span className="text-[11px] font-bold text-slate-400">
                配对成功的组合会手拉手收集在这里
              </span>
            ) : (
              pairedPairs.map((_, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-emerald-200 shadow-2xs text-xs font-bold text-emerald-700"
                >
                  <span>{groupA.emoji}</span>
                  <span className="text-[10px] text-emerald-400">🤝</span>
                  <span>{groupB.emoji}</span>
                </span>
              ))
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 w-full">
          {answerOpts.map((opt) => {
            const isAnswer = String(opt) === String(question.answer);
            const isSelected = selectedOption !== null && selectedOption !== undefined && String(selectedOption) === String(opt);
            const isWrongTried = isRetryMode
              ? wrongAttempts.some((w) => String(w) === String(opt))
              : feedback !== null && isSelected && !isAnswer;
            let btnClass = pairingComplete
              ? "bg-sky-500 hover:bg-sky-600 text-white shadow-md"
              : "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed";
            let badge: string | null = null;
            if (isDone && isAnswer) {
              btnClass = "bg-emerald-500 text-white ring-4 ring-emerald-200 shadow-md";
              badge = "✓";
            } else if (isWrongTried) {
              btnClass = "bg-rose-500 text-white ring-4 ring-rose-200 opacity-85";
              badge = "✕";
            } else if (isDone) {
              btnClass = "bg-sky-200 text-sky-900/50";
            }
            return (
              <button
                key={String(opt)}
                type="button"
                disabled={!pairingComplete || isDone || isWrongTried}
                onClick={() => onAnswer(opt)}
                className={`py-4 px-2 rounded-2xl font-extrabold text-lg sm:text-xl active:scale-95 transition-all flex items-center justify-center gap-1.5 ${btnClass}`}
              >
                <span>{opt}</span>
                {badge && <span className="text-xl">{badge}</span>}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (question.mode === "shape_find" && question.shape_board) {
    const { target_label, target_count, items } = question.shape_board;
    const renderGlyph = (it: { kind: string; label: string; color: string }) => {
      if (it.kind === "number") {
        return <span className="text-2xl font-black text-sky-700">{it.label}</span>;
      }
      if (it.kind === "circle") {
        return (
          <svg viewBox="0 0 60 60" className="w-12 h-12">
            <circle cx="30" cy="30" r="22" fill={it.color} />
          </svg>
        );
      }
      if (it.kind === "square") {
        return (
          <svg viewBox="0 0 60 60" className="w-12 h-12">
            <rect x="10" y="10" width="40" height="40" rx="4" fill={it.color} />
          </svg>
        );
      }
      if (it.kind === "rect") {
        return (
          <svg viewBox="0 0 60 60" className="w-14 h-12">
            <rect x="4" y="15" width="52" height="30" rx="4" fill={it.color} />
          </svg>
        );
      }
      if (it.kind === "triangle") {
        return (
          <svg viewBox="0 0 60 60" className="w-12 h-12">
            <polygon points="30,8 54,50 6,50" fill={it.color} />
          </svg>
        );
      }
      if (it.kind === "diamond") {
        return (
          <svg viewBox="0 0 60 60" className="w-12 h-12">
            <polygon points="30,6 52,30 30,54 8,30" fill={it.color} />
          </svg>
        );
      }
      return (
        <svg viewBox="0 0 60 60" className="w-12 h-12">
          <polygon points="30,6 37,22 54,23 41,34 45,51 30,42 15,51 19,34 6,23 23,22" fill={it.color} />
        </svg>
      );
    };

    const handleShapeTap = (it: { id: number; is_target: boolean }) => {
      if (feedback === "correct" || foundIds.includes(it.id)) return;
      if (it.is_target) {
        playFeedbackTone(true);
        const next = [...foundIds, it.id];
        setFoundIds(next);
        if (next.length >= target_count) {
          onAnswer("found_all");
        }
      } else {
        playFeedbackTone(false);
        setWrongShapeIds((prev) => (prev.includes(it.id) ? prev : [...prev, it.id]));
      }
    };

    return (
      <div className="w-full max-w-2xl bg-slate-50 rounded-3xl p-3.5 sm:p-4 mb-0">
        <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-slate-500 mb-2">
          <span>点击圈选所有【{target_label}】</span>
          <span className="text-emerald-600 font-extrabold">
            已找到 {foundIds.length} / {target_count}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          {items.map((it) => {
            const isFound = foundIds.includes(it.id);
            const isWrong = wrongShapeIds.includes(it.id);
            return (
              <button
                key={it.id}
                type="button"
                onClick={() => handleShapeTap(it)}
                className={`relative h-16 sm:h-20 rounded-2xl border-2 flex items-center justify-center transition-all active:scale-95 ${
                  isFound
                    ? "bg-emerald-50 border-emerald-500 ring-4 ring-emerald-200"
                    : isWrong
                      ? "bg-rose-50 border-rose-400 opacity-75"
                      : "bg-white border-slate-200 hover:border-sky-300 shadow-xs"
                }`}
              >
                <div className="scale-90 sm:scale-95">{renderGlyph(it)}</div>
                {isFound && (
                  <span className="absolute top-1 right-2 text-sm font-black text-emerald-600">✓</span>
                )}
                {isWrong && (
                  <span className="absolute top-1 right-2 text-sm font-black text-rose-500">✕</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (question.mode === "drag_sort" && question.sort_board) {
    const { cat_a, cat_b, items } = question.sort_board;
    const remaining = items.filter((it) => !sortedMap[it.id]);
    const renderSortChip = (it: { label: string; emoji?: string; shape?: string; color?: string }) => {
      const isPureNum = !it.shape && /^\d+$/.test(it.label.trim());
      return (
        <>
          {it.shape === "circle" ? (
            <span className="w-7 h-7 rounded-full inline-block shrink-0" style={{ backgroundColor: it.color }} />
          ) : it.shape === "square" ? (
            <span className="w-7 h-7 rounded-sm inline-block shrink-0" style={{ backgroundColor: it.color }} />
          ) : isPureNum ? null : (
            <span className="text-2xl sm:text-3xl">{it.emoji || "🔹"}</span>
          )}
          <span className={isPureNum ? "text-2xl sm:text-3xl font-black" : "text-lg sm:text-xl font-extrabold"}>
            {it.label}
          </span>
        </>
      );
    };

    const placeSelected = (targetCat: string) => {
      if (selectedSortId === null) return;
      const it = items.find((x) => x.id === selectedSortId);
      if (!it || sortedMap[it.id]) return;
      if (it.category === targetCat) {
        playFeedbackTone(true);
        const nextMap = { ...sortedMap, [it.id]: targetCat };
        setSortedMap(nextMap);
        setSelectedSortId(null);
        if (Object.keys(nextMap).length === items.length) {
          onAnswer("sorted_all");
        }
      } else {
        playFeedbackTone(false);
        setWrongSortBasket(targetCat);
        setTimeout(() => setWrongSortBasket(null), 500);
      }
    };

    return (
      <div className="w-full max-w-3xl bg-slate-50 rounded-3xl p-3.5 sm:p-5 space-y-3 sm:space-y-4 select-none">
        <div className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-3 sm:p-4">
          {remaining.length === 0 ? (
            <div className="h-14 sm:h-16 flex items-center justify-center">
              <span className="text-base sm:text-lg font-extrabold text-emerald-600">✓ 全部分类完成！</span>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 sm:gap-4 items-center">
              {items.map((it) => {
                const isPlaced = Boolean(sortedMap[it.id]);
                const isSel = selectedSortId === it.id;
                const isDragging = dragSort?.moved && dragSort.itemId === it.id;
                return (
                  <button
                    key={it.id}
                    type="button"
                    disabled={isPlaced}
                    onPointerDown={(e) => {
                      if (isPlaced) return;
                      e.preventDefault();
                      setDragSort({
                        itemId: it.id,
                        label: it.label,
                        emoji: it.emoji,
                        shape: it.shape,
                        color: it.color,
                        startX: e.clientX,
                        startY: e.clientY,
                        x: e.clientX,
                        y: e.clientY,
                        moved: false,
                        hoverCat: null,
                      });
                    }}
                    className={`touch-none flex items-center justify-center gap-1.5 px-2 h-14 sm:h-16 rounded-2xl border-2 border-b-4 font-extrabold transition-all ${
                      isPlaced
                        ? "opacity-0 scale-75 pointer-events-none"
                        : isDragging
                          ? "opacity-30 scale-95 bg-slate-100 border-slate-300 cursor-grabbing"
                          : isSel
                            ? "bg-amber-100 border-amber-400 ring-2 ring-amber-200 scale-105 cursor-grab"
                            : "bg-white hover:bg-sky-50 border-slate-200 border-b-slate-300 shadow-sm cursor-grab active:cursor-grabbing"
                    }`}
                  >
                    {renderSortChip(it)}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 sm:gap-5">
          {[cat_a, cat_b].map((cat) => {
            const placed = items.filter((it) => sortedMap[it.id] === cat);
            const isHover = dragSort?.moved && dragSort.hoverCat === cat;
            const isWrong = wrongSortBasket === cat;
            return (
              <button
                key={cat}
                ref={(el) => {
                  sortBasketRefs.current[cat] = el;
                }}
                type="button"
                disabled={selectedSortId === null && !dragSort?.moved}
                onClick={() => placeSelected(cat)}
                className={`rounded-3xl border-2 p-3.5 sm:p-4 text-left min-h-[116px] sm:min-h-[136px] flex flex-col justify-between transition-all ${
                  isWrong
                    ? "bg-rose-50 border-rose-400 ring-2 ring-rose-200"
                    : isHover
                      ? "bg-emerald-100 border-emerald-500 ring-4 ring-emerald-200 scale-[1.02]"
                      : selectedSortId !== null
                        ? "bg-sky-50 hover:bg-sky-100 border-sky-400 cursor-pointer"
                        : "bg-white border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                  <span className="font-black text-slate-800 text-base sm:text-lg">🧺 {cat}</span>
                  <span className="text-sm sm:text-base font-extrabold text-sky-600">{placed.length} / 3</span>
                </div>
                <div className="flex flex-wrap gap-2.5 pt-3">
                  {placed.map((it) => (
                    <span
                      key={it.id}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-base sm:text-lg font-black"
                    >
                      {it.label}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {dragSort?.moved && (
          <div
            className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 flex items-center justify-center gap-2 px-5 min-w-[84px] sm:min-w-[96px] h-16 sm:h-20 rounded-2xl border-2 border-sky-500 bg-white shadow-2xl font-extrabold text-slate-800 scale-110"
            style={{ left: dragSort.x, top: dragSort.y }}
          >
            {renderSortChip(dragSort)}
          </div>
        )}
      </div>
    );
  }

  if (question.mode === "clock_read" && question.clock) {
    const { hour, minute } = question.clock;
    const minAngle = minute * 6;
    const hourAngle = ((hour % 12) + minute / 60) * 30;
    return (
      <div className="mb-5 flex items-center justify-center bg-slate-50 rounded-3xl p-6 w-full max-w-md">
        <svg viewBox="0 0 160 160" className="w-48 h-48 sm:w-52 sm:h-52">
          <circle cx="80" cy="80" r="72" fill="#ffffff" stroke="#0ea5e9" strokeWidth="5" />
          {Array.from({ length: 60 }).map((_, mIdx) => {
            const isFive = mIdx % 5 === 0;
            const rad = ((mIdx * 6 - 90) * Math.PI) / 180;
            const x1 = 80 + Math.cos(rad) * 68;
            const y1 = 80 + Math.sin(rad) * 68;
            const innerR = isFive ? 61.5 : 64.5;
            const x2 = 80 + Math.cos(rad) * innerR;
            const y2 = 80 + Math.sin(rad) * innerR;
            return (
              <line
                key={`tick-${mIdx}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isFive ? "#0284c7" : "#94a3b8"}
                strokeWidth={isFive ? "2.2" : "1.1"}
                strokeLinecap="round"
              />
            );
          })}
          {Array.from({ length: 12 }).map((_, i) => {
            const num = i + 1;
            const rad = ((num * 30 - 90) * Math.PI) / 180;
            const tx = 80 + Math.cos(rad) * 51;
            const ty = 80 + Math.sin(rad) * 51;
            return (
              <text
                key={num}
                x={tx}
                y={ty}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="12"
                fontWeight="800"
                fill="#334155"
              >
                {num}
              </text>
            );
          })}
          {/* Hour hand */}
          <line
            x1="80"
            y1="80"
            x2={80 + Math.cos(((hourAngle - 90) * Math.PI) / 180) * 36}
            y2={80 + Math.sin(((hourAngle - 90) * Math.PI) / 180) * 36}
            stroke="#0f172a"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Minute hand */}
          <line
            x1="80"
            y1="80"
            x2={80 + Math.cos(((minAngle - 90) * Math.PI) / 180) * 52}
            y2={80 + Math.sin(((minAngle - 90) * Math.PI) / 180) * 52}
            stroke="#ef4444"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="80" cy="80" r="5" fill="#0ea5e9" />
        </svg>
      </div>
    );
  }

  if (question.mode === "money_shop" && question.shop) {
    return <MoneyShopGame question={question} feedback={feedback} onAnswer={onAnswer} />;
  }

  if (question.mode === "number_pattern" && question.sequence) {
    const isRetryMode = wrongAttempts !== undefined;
    const isDone = isRetryMode ? feedback === "correct" : feedback !== null;
    const isPatternFilled = !patternFlyState && (patternSlotRevealed || feedback === "correct");

    return (
      <div className="w-full flex flex-col items-center gap-8 sm:gap-10">
        <FlyToSlotOverlay flyState={patternFlyState} durationMs={650} landedScale={1.1}>
          {(val) => (
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-emerald-500 text-white border-2 border-white shadow-2xl flex items-center justify-center text-2xl sm:text-3xl font-black">
              {val}
            </div>
          )}
        </FlyToSlotOverlay>

        <div className="flex items-center justify-center gap-2.5 flex-wrap bg-sky-50 border-2 border-sky-200 rounded-3xl px-5 py-5 w-full max-w-2xl">
          {question.sequence.map((val, idx) => {
            const isBlank = val === null;
            return (
              <div key={idx} className="flex items-center gap-2.5">
                <div
                  ref={isBlank ? patternSlotRef : undefined}
                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center text-2xl sm:text-3xl font-black border-2 transition-all duration-300 ${
                    isBlank
                      ? isPatternFilled
                        ? "bg-emerald-500 border-emerald-600 text-white shadow-lg scale-110"
                        : "bg-amber-100 border-amber-400 text-amber-700 animate-pulse"
                      : "bg-white border-sky-200 text-slate-800"
                  }`}
                >
                  {isBlank ? (isPatternFilled ? String(question.answer) : "?") : val}
                </div>
                {idx < question.sequence!.length - 1 && <span className="text-slate-400 font-bold">→</span>}
              </div>
            );
          })}
        </div>

        {question.options && (
          <div className="grid grid-cols-2 gap-4 w-full max-w-lg">
            {question.options.map((opt) => {
              const isAnswer = String(opt) === String(question.answer);
              const isSelected = selectedOption !== null && selectedOption !== undefined && String(opt) === String(selectedOption);
              const isWrongTried = isRetryMode
                ? wrongAttempts.some((w) => String(w) === String(opt))
                : feedback !== null && isSelected && !isAnswer;
              let btnClass = "bg-sky-500 hover:bg-sky-600 text-white border-sky-700";
              let badge: string | null = null;
              if (isDone && isAnswer) {
                btnClass = "bg-emerald-500 text-white border-emerald-700 ring-4 ring-emerald-200";
                badge = "✓";
              } else if (isWrongTried) {
                btnClass = "bg-rose-500 text-white border-rose-700 ring-4 ring-rose-200 opacity-85";
                badge = "✕";
              } else if (isDone) {
                btnClass = "bg-slate-100 text-slate-400 border-transparent opacity-35 scale-95 shadow-none";
              }
              return (
                <button
                  key={String(opt)}
                  type="button"
                  disabled={isDone || isWrongTried || Boolean(patternFlyState)}
                  onClick={(e) => {
                    if (isAnswer && patternSlotRef.current) {
                      triggerPatternFly(String(opt), e.currentTarget, patternSlotRef.current, 650, () => {
                        setPatternSlotRevealed(true);
                      });
                    }
                    onAnswer(opt);
                  }}
                  className={`py-5 px-4 rounded-2xl border-b-4 font-extrabold text-2xl sm:text-3xl shadow-md active:scale-95 transition-all duration-500 flex items-center justify-center gap-2 ${btnClass}`}
                >
                  <span>{opt}</span>
                  {badge && <span className="text-2xl sm:text-3xl">{badge}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (question.mode === "compare_count" && question.group_a && question.group_b) {
    const sides = [
      { key: "左边", group: question.group_a, baseStyle: "bg-sky-50 border-sky-200 hover:border-sky-400" },
      { key: "右边", group: question.group_b, baseStyle: "bg-amber-50 border-amber-200 hover:border-amber-400" },
    ];
    return (
      <div className="w-full max-w-2xl mb-4">
        <div className="grid grid-cols-2 gap-4 w-full">
          {sides.map(({ key, group, baseStyle }) => {
            const isAnswer = String(question.answer) === key;
            const isSelected = selectedOption !== null && selectedOption !== undefined && String(selectedOption) === key;
            const isRetryMode = wrongAttempts !== undefined;
            const isDone = isRetryMode ? feedback === "correct" : feedback !== null;
            const isWrongTried = isRetryMode
              ? wrongAttempts.some((w) => String(w) === key)
              : feedback !== null && isSelected && !isAnswer;
            let cardClass = baseStyle;
            let badge: string | null = null;
            if (isDone && isAnswer) {
              cardClass = "bg-emerald-100 border-emerald-500 ring-4 ring-emerald-200";
              badge = "✓";
            } else if (isWrongTried) {
              cardClass = "bg-rose-100 border-rose-500 ring-4 ring-rose-200 opacity-85";
              badge = "✕";
            } else if (isDone) {
              cardClass = "bg-slate-50 border-slate-200 opacity-60";
            }
            return (
              <button
                key={key}
                type="button"
                disabled={isDone || isWrongTried}
                onClick={() => onAnswer(key)}
                className={`relative rounded-3xl p-5 sm:p-6 border-4 flex flex-col items-center justify-center min-h-[170px] transition-all active:scale-95 shadow-sm hover:shadow-md ${cardClass}`}
              >
                {badge && (
                  <span
                    className={`absolute top-3 right-4 text-2xl sm:text-3xl font-extrabold ${
                      badge === "✓" ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {badge}
                  </span>
                )}
                <div className="flex flex-wrap justify-center gap-2 text-4xl sm:text-5xl">
                  {Array.from({ length: group.count }).map((_, i) => (
                    <span key={i}>{group.emoji}</span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
}
