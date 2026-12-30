import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { CheckCircle2, Sparkles } from "lucide-react";
import { playFeedbackTone } from "../../utils/audio";
import type { AnimatedPracticeQuestion } from "../../utils/skillAnimatedPracticeGen";

interface Props {
  question: AnimatedPracticeQuestion;
  alreadySolved?: boolean;
  onSolved: (hadWrong: boolean) => void;
}

interface FlyingChip {
  text: string;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
}

export function SkillAnimatedPractice({ question, alreadySolved = false, onSolved }: Props) {
  const [filled, setFilled] = useState<Record<number, string>>({});
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [wrongOpt, setWrongOpt] = useState<string | null>(null);
  const [wrongHint, setWrongHint] = useState<string | null>(null);
  const [hadWrong, setHadWrong] = useState(false);
  const [completed, setCompleted] = useState(alreadySolved);
  const [flyingChip, setFlyingChip] = useState<FlyingChip | null>(null);

  const slotRefs = useRef<Record<number, HTMLSpanElement | null>>({});
  const flyTimerRef = useRef<number | null>(null);

  const expectedList: string[] =
    question.kind === "tree_mult"
      ? question.blankKeys.map((k) => {
          const allVals = [
            question.rowLabels[0],
            question.rowLabels[1],
            question.colLabels[0],
            question.colLabels[1],
            question.cells[0],
            question.cells[1],
            question.cells[2],
            question.cells[3],
            question.total,
          ];
          return allVals[k];
        })
      : question.rows.flatMap((r) => r.parts.filter((p) => p.type === "slot").map((p) => p.answer));

  const slotOptionsList: string[][] =
    question.kind === "tree_mult"
      ? question.slotOptions
      : question.rows.flatMap((r) => r.parts.filter((p) => p.type === "slot").map((p) => p.options));

  const clearFlyTimer = () => {
    if (flyTimerRef.current !== null) {
      window.clearTimeout(flyTimerRef.current);
      flyTimerRef.current = null;
    }
  };

  useEffect(() => {
    clearFlyTimer();
    setFlyingChip(null);
    if (alreadySolved) {
      const all: Record<number, string> = {};
      expectedList.forEach((ans, i) => {
        all[i] = ans;
      });
      setFilled(all);
      setCompleted(true);
    } else {
      setFilled({});
      setWrongIdx(null);
      setWrongOpt(null);
      setWrongHint(null);
      setHadWrong(false);
      setCompleted(false);
    }
    return () => clearFlyTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.prompt, alreadySolved]);

  const activeSlotOrderIdx = expectedList.findIndex((_, i) => filled[i] === undefined);
  const allFilled = activeSlotOrderIdx === -1;
  const currentOptions = activeSlotOrderIdx >= 0 ? slotOptionsList[activeSlotOrderIdx] || [] : [];

  const commitSlot = (orderIdx: number, val: string) => {
    setFilled((prev) => {
      const nextFilled = { ...prev, [orderIdx]: val };
      if (Object.keys(nextFilled).length === expectedList.length) {
        setCompleted(true);
        onSolved(hadWrong);
      }
      return nextFilled;
    });
  };

  const tryPlace = (orderIdx: number, val: string, sourceEl?: HTMLElement | null) => {
    if (completed || flyingChip || filled[orderIdx] !== undefined) return;
    const trimmed = val.trim();
    if (!trimmed) return;

    if (trimmed === expectedList[orderIdx]) {
      playFeedbackTone(true);
      setWrongIdx(null);
      setWrongOpt(null);
      setWrongHint(null);

      const targetEl = slotRefs.current[orderIdx];
      if (sourceEl && targetEl) {
        const from = sourceEl.getBoundingClientRect();
        const to = targetEl.getBoundingClientRect();
        const startX = from.left + from.width / 2;
        const startY = from.top + from.height / 2;
        const dx = to.left + to.width / 2 - startX;
        const dy = to.top + to.height / 2 - startY;
        setFlyingChip({ text: trimmed, startX, startY, dx, dy });
        clearFlyTimer();
        flyTimerRef.current = window.setTimeout(() => {
          setFlyingChip(null);
          commitSlot(orderIdx, trimmed);
        }, 330);
      } else {
        commitSlot(orderIdx, trimmed);
      }
    } else {
      playFeedbackTone(false);
      setHadWrong(true);
      setWrongIdx(orderIdx);
      setWrongOpt(trimmed);
      setWrongHint(question.hint);
      window.setTimeout(() => {
        setWrongIdx(null);
        setWrongOpt(null);
      }, 600);
    }
  };

  const renderTreeMult = () => {
    if (question.kind !== "tree_mult") return null;
    const keyToOrder = new Map<number, number>();
    question.blankKeys.forEach((k, oi) => keyToOrder.set(k, oi));

    const getVal = (key: number, fallback: string): { val?: string; orderIdx?: number } => {
      const oi = keyToOrder.get(key);
      if (oi === undefined) return { val: fallback };
      return { val: filled[oi], orderIdx: oi };
    };

    const cellsDone = [4, 5, 6, 7].every((k) => {
      const oi = keyToOrder.get(k);
      return oi === undefined || filled[oi] !== undefined;
    });

    const activeBlankKey = activeSlotOrderIdx >= 0 ? question.blankKeys[activeSlotOrderIdx] : -1;
    const activeTreeKeys =
      activeBlankKey === 4
        ? [0, 2]
        : activeBlankKey === 5
        ? [0, 3]
        : activeBlankKey === 6
        ? [1, 2]
        : activeBlankKey === 7
        ? [1, 3]
        : [];

    const renderSlotChip = (key: number, fallback: string, sizeCls = "min-w-[44px] h-8 px-2 text-sm") => {
      const { val, orderIdx } = getVal(key, fallback);
      const treeLit = activeTreeKeys.includes(key);
      if (orderIdx === undefined) {
        return (
          <span
            className={`inline-flex items-center justify-center px-2 py-0.5 rounded-lg font-black transition-all duration-300 ${
              treeLit ? "bg-amber-300 text-amber-950 ring-2 ring-amber-400 scale-110" : "text-slate-800"
            }`}
          >
            {val}
          </span>
        );
      }
      const isActive = activeSlotOrderIdx === orderIdx && !val;
      const isWrong = wrongIdx === orderIdx;
      return (
        <span
          ref={(el) => {
            slotRefs.current[orderIdx] = el;
          }}
          onDragOver={(e) => {
            if (!val) e.preventDefault();
          }}
          onDrop={(e) => {
            if (val) return;
            e.preventDefault();
            const d = e.dataTransfer.getData("text/plain");
            if (d) tryPlace(orderIdx, d);
          }}
          className={`inline-flex items-center justify-center rounded-xl border-2 font-black transition-all duration-300 ${sizeCls} ${
            val
              ? `bg-emerald-500 border-emerald-500 text-white shadow-xs ${treeLit ? "ring-3 ring-amber-400 scale-110" : ""}`
              : isWrong
              ? "bg-rose-50 border-rose-400 text-rose-500 animate-pulse"
              : isActive
              ? "bg-white border-dashed border-indigo-500 text-indigo-500 ring-2 ring-indigo-200"
              : "bg-slate-50 border-dashed border-slate-300 text-slate-300"
          }`}
        >
          {val ?? "？"}
        </span>
      );
    };

    const placeCols = question.total.length >= 5 ? ["万", "千", "百", "十", "个"] : ["千", "百", "十", "个"];

    const renderAlignedVerticalCell = (key: number, fallback: string, isTotal = false) => {
      const { val, orderIdx } = getVal(key, fallback);
      if (orderIdx === undefined) {
        const padded = (val || "").padStart(placeCols.length, " ").split("");
        return (
          <div className="flex items-center font-black text-slate-800">
            {padded.map((ch, di) => (
              <span key={di} className="w-6 sm:w-7 text-center">
                {ch === " " ? "" : ch}
              </span>
            ))}
          </div>
        );
      }

      const isActive = activeSlotOrderIdx === orderIdx && !val;
      const isWrong = wrongIdx === orderIdx;

      if (val) {
        const emptyCount = Math.max(0, placeCols.length - val.length);
        return (
          <div className="flex items-center">
            {Array.from({ length: emptyCount }, (_, ei) => (
              <span key={`e-${ei}`} className="w-6 sm:w-7" />
            ))}
            <span
              ref={(el) => {
                slotRefs.current[orderIdx] = el;
              }}
              className={`inline-flex items-center rounded-xl bg-emerald-500 text-white font-black shadow-xs py-0.5 animate-skill-split ${
                isTotal ? "text-lg sm:text-xl" : "text-base sm:text-lg"
              }`}
            >
              {val.split("").map((ch, di) => (
                <span key={di} className="w-6 sm:w-7 text-center">
                  {ch}
                </span>
              ))}
            </span>
          </div>
        );
      }

      return (
        <div className="flex items-center justify-end" style={{ width: `${placeCols.length * 24}px` }}>
          <span
            ref={(el) => {
              slotRefs.current[orderIdx] = el;
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const d = e.dataTransfer.getData("text/plain");
              if (d) tryPlace(orderIdx, d);
            }}
            className={`inline-flex items-center justify-center min-w-[54px] h-8 px-2 rounded-xl border-2 font-black text-sm sm:text-base transition-all duration-300 ${
              isWrong
                ? "bg-rose-50 border-rose-400 text-rose-500 animate-pulse"
                : isActive
                ? "bg-white border-dashed border-indigo-500 text-indigo-500 ring-2 ring-indigo-200"
                : "bg-slate-50 border-dashed border-slate-300 text-slate-300"
            }`}
          >
            ？
          </span>
        </div>
      );
    };

    const pairs = [
      { key: 4, lVal: question.rowLabels[0], rVal: question.colLabels[0], val: question.cells[0] },
      { key: 5, lVal: question.rowLabels[0], rVal: question.colLabels[1], val: question.cells[1] },
      { key: 6, lVal: question.rowLabels[1], rVal: question.colLabels[0], val: question.cells[2] },
      { key: 7, lVal: question.rowLabels[1], rVal: question.colLabels[1], val: question.cells[3] },
    ];

    return (
      <div className="w-full max-w-md mx-auto bg-slate-50/70 rounded-2xl border border-indigo-100 p-2.5 sm:p-3 space-y-2">
        <div className="flex items-start justify-center gap-4 sm:gap-7">
          <div className="flex flex-col items-center">
            <div className="px-3 py-0.5 rounded-xl bg-indigo-500 text-white font-black text-base">
              {question.leftVal}
            </div>
            <svg viewBox="0 0 100 18" className="w-20 h-3.5 text-indigo-300" fill="none">
              <path d="M50 0 L22 16 M50 0 L78 16" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <div className="flex items-center gap-2">
              {renderSlotChip(0, question.rowLabels[0], "min-w-[40px] h-7 px-2 text-sm")}
              {renderSlotChip(1, question.rowLabels[1], "min-w-[40px] h-7 px-2 text-sm")}
            </div>
          </div>

          <div className="pt-1 text-lg font-black text-slate-400">×</div>

          <div className="flex flex-col items-center">
            <div className="px-3 py-0.5 rounded-xl bg-sky-500 text-white font-black text-base">
              {question.rightVal}
            </div>
            <svg viewBox="0 0 100 18" className="w-20 h-3.5 text-sky-300" fill="none">
              <path d="M50 0 L22 16 M50 0 L78 16" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <div className="flex items-center gap-2">
              {renderSlotChip(2, question.colLabels[0], "min-w-[40px] h-7 px-2 text-sm")}
              {renderSlotChip(3, question.colLabels[1], "min-w-[40px] h-7 px-2 text-sm")}
            </div>
          </div>
        </div>

        <div className="border-t border-dashed border-sky-200/80 pt-1.5">
          <div className="w-fit mx-auto font-mono tabular-nums text-base sm:text-lg font-extrabold space-y-0.5">
            {/* Place-Value Header (千 百 十 个) */}
            <div className="flex items-center justify-end px-2 text-[10px] font-sans font-extrabold text-slate-400">
              <span
                className={`transition-all duration-700 overflow-hidden ${
                  !cellsDone ? "max-w-[140px] mr-2" : "max-w-0 mr-0"
                }`}
              />
              <span className="w-4" />
              <div className="flex items-center">
                {placeCols.map((lbl) => (
                  <span key={lbl} className="w-6 sm:w-7 text-center">
                    {lbl}
                  </span>
                ))}
              </div>
            </div>

            {pairs.map((p, idx) => (
              <div key={p.key} className="flex items-center justify-end px-2">
                <span
                  className={`inline-block text-slate-500 transition-all duration-700 overflow-hidden whitespace-nowrap ${
                    !cellsDone ? "max-w-[140px] opacity-100 mr-2" : "max-w-0 opacity-0 mr-0"
                  }`}
                >
                  {p.lVal.padStart(2, "\u00A0")} × {p.rVal.padStart(2, "\u00A0")} =
                </span>
                <span className="w-4 text-left text-xs text-slate-400 font-sans">
                  {cellsDone && idx === pairs.length - 1 ? "+" : ""}
                </span>
                {renderAlignedVerticalCell(p.key, p.val)}
              </div>
            ))}

            <div className="border-t-2 border-slate-700 pt-1 px-2 flex items-center justify-end">
              <span
                className={`transition-all duration-700 overflow-hidden ${
                  !cellsDone ? "max-w-[140px] mr-2" : "max-w-0 mr-0"
                }`}
              />
              <span className="w-4 text-left text-xs text-emerald-600 font-sans font-black">=</span>
              {renderAlignedVerticalCell(8, question.total, true)}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderFormulaSteps = () => {
    if (question.kind !== "formula_steps") return null;
    let slotCursor = 0;
    let prevRowDone = true;

    return (
      <div className="w-full max-w-xl mx-auto space-y-2">
        {question.rows.map((row, rIdx) => {
          const rowStartCursor = slotCursor;
          const rowSlotCount = row.parts.filter((p) => p.type === "slot").length;
          slotCursor += rowSlotCount;

          if (!prevRowDone) return null;

          const thisRowDone = Array.from({ length: rowSlotCount }, (_, k) => rowStartCursor + k).every(
            (oi) => filled[oi] !== undefined
          );
          prevRowDone = thisRowDone;

          let localCursor = rowStartCursor;
          return (
            <div
              key={rIdx}
              className="rounded-2xl bg-white border-2 border-indigo-100 p-3 space-y-1.5 animate-skill-fly"
            >
              <div className="text-[11px] font-bold text-indigo-600">{row.caption}</div>
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-base sm:text-xl font-extrabold text-slate-800">
                {row.parts.map((part, pIdx) => {
                  if (part.type === "text") {
                    return <span key={pIdx}>{part.text}</span>;
                  }
                  const oi = localCursor++;
                  const val = filled[oi];
                  const isActive = activeSlotOrderIdx === oi && !val;
                  const isWrong = wrongIdx === oi;
                  return (
                    <span
                      key={pIdx}
                      ref={(el) => {
                        slotRefs.current[oi] = el;
                      }}
                      onDragOver={(e) => {
                        if (!val) e.preventDefault();
                      }}
                      onDrop={(e) => {
                        if (val) return;
                        e.preventDefault();
                        const d = e.dataTransfer.getData("text/plain");
                        if (d) tryPlace(oi, d);
                      }}
                      className={`inline-flex items-center justify-center min-w-[52px] h-9 px-2.5 rounded-xl border-2 font-black transition-all duration-300 ${
                        val
                          ? "bg-emerald-500 border-emerald-500 text-white shadow-xs"
                          : isWrong
                          ? "bg-rose-50 border-rose-400 text-rose-500 animate-pulse"
                          : isActive
                          ? "bg-indigo-50/60 border-dashed border-indigo-500 text-indigo-500 ring-2 ring-indigo-200"
                          : "bg-slate-50 border-dashed border-slate-300 text-slate-300"
                      }`}
                    >
                      {val ?? "？"}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="w-full space-y-2.5">
      {/* Flying Pill Overlay */}
      {flyingChip && (
        <div
          style={
            {
              left: `${flyingChip.startX}px`,
              top: `${flyingChip.startY}px`,
              "--dx": `${flyingChip.dx}px`,
              "--dy": `${flyingChip.dy}px`,
            } as CSSProperties
          }
          className="fixed z-50 pointer-events-none px-4 py-1.5 rounded-2xl bg-emerald-500 text-white font-black text-base shadow-lg animate-skill-chip-fly"
        >
          {flyingChip.text}
        </div>
      )}

      {question.kind === "tree_mult" ? renderTreeMult() : renderFormulaSteps()}

      {wrongHint && (
        <div className="max-w-xl mx-auto text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-1.5 text-center">
          💡 {wrongHint}
        </div>
      )}

      {!allFilled ? (
        <div className="max-w-xl mx-auto pt-0.5">
          {/* Focused 4-Option Row for the Current Active Slot */}
          <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
            {currentOptions.map((opt) => {
              const isWrongOpt = wrongOpt === opt;
              return (
                <button
                  key={`${activeSlotOrderIdx}-${opt}`}
                  type="button"
                  disabled={Boolean(flyingChip)}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", opt);
                  }}
                  onClick={(e) => {
                    if (activeSlotOrderIdx >= 0) {
                      tryPlace(activeSlotOrderIdx, opt, e.currentTarget);
                    }
                  }}
                  className={`py-2.5 px-2 rounded-2xl font-black text-sm sm:text-base border-2 transition-all active:scale-95 cursor-pointer ${
                    isWrongOpt
                      ? "bg-rose-50 border-rose-300 text-rose-500 animate-pulse"
                      : "bg-white border-indigo-200 text-indigo-700 shadow-xs hover:border-indigo-400 hover:-translate-y-0.5"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="max-w-xl mx-auto rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-black text-emerald-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
          <span>太棒了！按动画步骤全部解出！</span>
        </div>
      )}
    </div>
  );
}
