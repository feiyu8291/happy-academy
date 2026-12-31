import { useEffect, useRef, useState } from "react";
import { Delete } from "lucide-react";
import type { MathQuestion } from "../../types";
import { COMPARE_OPTION_META } from "../../utils/mathCompare";
import { QuizSections } from "../QuizSections";
import { CompareSymbolGame } from "./CompareSymbolGame";
import { FlyToSlotOverlay, useFlyToSlot } from "./FlyToSlotOverlay";

interface Props {
  question: MathQuestion;
  useKeypad: boolean;
  reserveAnswerSpace?: boolean;
  feedback: "correct" | "wrong" | null;
  selectedOption?: number | string | null;
  wrongAttempts?: (number | string)[];
  onAnswer: (chosen: number | string) => void;
}

const ARITH_MODES = new Set([
  "add_10", "sub_10", "add_20", "sub_20", "add_tens", "make_ten", "break_ten",
  "arith_fill", "arith_chain", "arith_compare", "add_100", "sub_100", "arith_mix_100",
  "mult_random", "mult_formula", "mult_mix",
  "div_share", "div_table", "div_fill", "div_remainder",
  "add_1000", "sub_1000", "mult_2digit", "div_multi", "arith_bracket", "frac_compare", "decimal_1d",
]);

const KID_AVATARS = ["👦", "👧", "🧒", "👶", "🧑"];
const DIV_SHARE_FLY_MS = 420;

export function getDivShareTiming(total: number): { stepDelay: number; flyMs: number; totalMs: number } {
  const stepDelay = total <= 8 ? 160 : total <= 16 ? 115 : 85;
  const totalMs = total > 0 ? (total - 1) * stepDelay + DIV_SHARE_FLY_MS : 0;
  return { stepDelay, flyMs: DIV_SHARE_FLY_MS, totalMs };
}

interface DivFlyItem {
  id: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  delay: number;
}

function renderCompareValue(raw: string, colorCls: string) {
  const fracMatch = raw.trim().match(/^(\d+)\s*\/\s*(\d+)$/);
  if (fracMatch) {
    return (
      <span className={`inline-flex flex-col items-center justify-center leading-none select-none ${colorCls}`}>
        <span className="px-2 pb-1 text-2xl sm:text-3xl font-black">{fracMatch[1]}</span>
        <span className="w-full min-w-[2.25rem] border-t-[3px] border-current rounded-full" />
        <span className="px-2 pt-1 text-2xl sm:text-3xl font-black">{fracMatch[2]}</span>
      </span>
    );
  }
  return <span className={`text-3xl sm:text-4xl font-black ${colorCls}`}>{raw}</span>;
}

export function isArithMode(mode?: string): boolean {
  return Boolean(mode && ARITH_MODES.has(mode));
}

export function ArithmeticQuiz({ question, useKeypad, feedback, selectedOption, wrongAttempts, onAnswer }: Props) {
  const [keypadValue, setKeypadValue] = useState("");
  const [slotRevealed, setSlotRevealed] = useState(false);
  const blankSlotRef = useRef<HTMLSpanElement | null>(null);
  const splitSlotRef = useRef<SVGRectElement | null>(null);
  const divItemRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const divBasketRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [divFlyItems, setDivFlyItems] = useState<DivFlyItem[]>([]);
  const [divKidCounts, setDivKidCounts] = useState<number[]>([]);
  const [divSettled, setDivSettled] = useState(false);
  const { flyState, triggerFly, resetFly } = useFlyToSlot<string>();
  const allowKeypad =
    useKeypad &&
    question.mode !== "arith_compare" &&
    question.mode !== "frac_compare" &&
    question.mode !== "decimal_1d" &&
    question.mode !== "div_remainder";

  const isKeypadLocked = wrongAttempts ? feedback === "correct" : feedback !== null;

  useEffect(() => {
    setKeypadValue("");
    setSlotRevealed(false);
    setDivFlyItems([]);
    setDivKidCounts([]);
    setDivSettled(false);
    resetFly();
  }, [question, resetFly]);

  useEffect(() => {
    if (question.mode !== "div_share" || feedback !== "correct") return;
    const total = question.a || 0;
    const kids = question.b || 0;
    if (total <= 0 || kids <= 0) return;

    const { stepDelay, flyMs, totalMs } = getDivShareTiming(total);
    const items: DivFlyItem[] = [];
    for (let i = 0; i < total; i += 1) {
      const srcEl = divItemRefs.current[i];
      const dstEl = divBasketRefs.current[i % kids];
      if (!srcEl || !dstEl) continue;
      const sRect = srcEl.getBoundingClientRect();
      const dRect = dstEl.getBoundingClientRect();
      const sx = sRect.left + sRect.width / 2;
      const sy = sRect.top + sRect.height / 2;
      const dx = dRect.left + dRect.width / 2 - sx;
      const dy = dRect.top + dRect.height / 2 - sy;
      items.push({ id: i, startX: sx, startY: sy, dx, dy, delay: i * stepDelay });
    }
    if (items.length === 0) {
      setDivSettled(true);
      return;
    }

    setDivFlyItems(items);
    setDivKidCounts(Array.from({ length: kids }, () => 0));

    const timers: number[] = [];
    items.forEach((it, idx) => {
      const kidIdx = idx % kids;
      const t = window.setTimeout(() => {
        setDivKidCounts((prev) => prev.map((c, k) => (k === kidIdx ? c + 1 : c)));
      }, it.delay + Math.round(flyMs * 0.85));
      timers.push(t);
    });

    const settleTimer = window.setTimeout(() => {
      setDivSettled(true);
    }, totalMs + 220);
    timers.push(settleTimer);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [question, feedback]);

  useEffect(() => {
    if (!allowKeypad || isKeypadLocked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        setKeypadValue((v) => (v.length < 3 ? v + e.key : v));
      } else if (e.key === "Backspace") {
        e.preventDefault();
        setKeypadValue((v) => v.slice(0, -1));
      } else if (e.key === "Enter" && keypadValue) {
        e.preventDefault();
        onAnswer(keypadValue);
        if (wrongAttempts && String(keypadValue).trim() !== String(question.answer)) {
          setKeypadValue("");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [allowKeypad, isKeypadLocked, keypadValue, onAnswer, wrongAttempts, question.answer]);

  if ((question.mode === "arith_compare" || question.mode === "frac_compare") && question.prompt.includes("( ? )")) {
    const [lhsStr, rhsStr] = question.prompt.split("( ? )").map((s) => s.trim());
    return (
      <QuizSections question={(
        <CompareSymbolGame
          leftNode={renderCompareValue(lhsStr, "text-sky-700")}
          rightNode={renderCompareValue(rhsStr, "text-emerald-700")}
          options={question.options || [">", "<", "="]}
          answer={String(question.answer)}
          feedback={feedback}
          wrongAttempts={wrongAttempts}
          onAnswer={onAnswer}
        />
      )} />
    );
  }

  const hasBlankParen = !question.split_hint && question.mode !== "div_share" && question.prompt.includes("( ? )");
  const hasTrailingQ = !hasBlankParen && !question.split_hint && question.mode !== "div_share" && /=\s*\?$/.test(question.prompt.trim());
  const hasInlineSlot = hasBlankParen || hasTrailingQ;
  const hasFlySlot = (hasInlineSlot || Boolean(question.split_hint)) && !allowKeypad;
  const isSlotFilled = !flyState && (slotRevealed || feedback === "correct");

  const renderPromptExpr = () => {
    if (!hasInlineSlot) {
      return question.prompt;
    }
    const parts = hasBlankParen
      ? question.prompt.split("( ? )")
      : [question.prompt.replace(/\?\s*$/, ""), ""];
    const hasKeypadInput = allowKeypad && keypadValue.length > 0;
    const slotText = isSlotFilled
      ? String(question.answer)
      : hasKeypadInput
        ? keypadValue
        : "?";
    const slotStyle = isSlotFilled
      ? "bg-emerald-500 border-emerald-600 text-white shadow-lg scale-110"
      : allowKeypad && feedback === "wrong" && !hasKeypadInput
        ? "bg-rose-50 border-dashed border-rose-400 text-rose-500"
        : hasKeypadInput
          ? "bg-indigo-50 border-solid border-indigo-500 text-indigo-700 shadow-sm"
          : "bg-sky-50 border-dashed border-sky-400 text-sky-600";
    return (
      <span className="inline-flex items-center justify-center flex-wrap gap-2 sm:gap-3">
        <span>{parts[0].trim()}</span>
        <span
          ref={blankSlotRef}
          className={`inline-flex items-center justify-center min-w-[76px] sm:min-w-[100px] h-16 sm:h-20 px-4 rounded-2xl border-2 transition-all duration-300 ${slotStyle}`}
        >
          {slotText}
        </span>
        {parts[1]?.trim() && <span>{parts[1].trim()}</span>}
      </span>
    );
  };

  const prompt = (
    <div className="w-full flex flex-col items-center">
      {!question.split_hint && question.mode !== "div_share" && (
        <div className="font-extrabold text-slate-800 mb-3 text-center text-5xl sm:text-6xl md:text-7xl tracking-wider">
          {renderPromptExpr()}
        </div>
      )}

      {allowKeypad && question.mode === "div_share" && (
        <div className="inline-flex items-center gap-2 mb-2 text-base sm:text-lg font-extrabold text-slate-700">
          <span>每人</span>
          <span
            className={`inline-flex items-center justify-center min-w-[56px] h-11 px-3 rounded-2xl border-2 text-xl font-black transition-all ${
              feedback === "correct"
                ? "bg-emerald-500 border-emerald-600 text-white"
                : keypadValue
                  ? "bg-indigo-50 border-solid border-indigo-500 text-indigo-700"
                  : "bg-sky-50 border-dashed border-sky-400 text-sky-600"
            }`}
          >
            {feedback === "correct" ? String(question.answer) : keypadValue || "?"}
          </span>
          <span>个</span>
        </div>
      )}

      {question.split_hint && (() => {
        const sh = question.split_hint;
        const solved = !flyState && (slotRevealed || feedback === "correct");
        const hasKeypadTyped = allowKeypad && !solved && keypadValue.length > 0;
        const isMakeTen = sh.method === "凑十法";
        const isBreakTen = sh.method === "破十法";
        const askPart2 = isMakeTen && sh.ask === "part2";
        const p2Text = askPart2
          ? solved
            ? String(sh.part2)
            : hasKeypadTyped
              ? keypadValue
              : "?"
          : String(sh.part2);
        const resText = !askPart2
          ? solved
            ? String(sh.result)
            : hasKeypadTyped
              ? keypadValue
              : "?"
          : solved
            ? String(sh.result)
            : "?";
        const targetFill = (isTarget: boolean) =>
          isTarget && solved ? "#10b981" : isTarget && hasKeypadTyped ? "#eef2ff" : "#ffffff";
        const targetStroke = (isTarget: boolean, defaultColor: string) =>
          isTarget && solved ? "#059669" : isTarget && hasKeypadTyped ? "#6366f1" : defaultColor;
        const targetTextFill = (isTarget: boolean, defaultColor: string) =>
          isTarget && solved ? "#ffffff" : isTarget && hasKeypadTyped ? "#4338ca" : defaultColor;

return (
          <div className="max-w-full bg-emerald-50/80 border-2 border-emerald-200 rounded-3xl px-5 py-4 mb-4 flex flex-col items-center gap-2">
            <span className="px-3.5 py-0.5 rounded-full bg-emerald-500 text-white text-xs font-extrabold">
              {sh.method}图解
            </span>

            {isMakeTen ? (
              <svg viewBox="0 0 320 145" className="w-72 sm:w-80 max-w-full h-auto">
                {/* Top equation: a + b = ? */}
                <text x="65" y="34" textAnchor="middle" fontSize="30" fontWeight="900" fill="#0f172a">{sh.a}</text>
                <text x="115" y="34" textAnchor="middle" fontSize="26" fontWeight="800" fill="#64748b">+</text>
                <text x="165" y="34" textAnchor="middle" fontSize="30" fontWeight="900" fill="#0f172a">{sh.b}</text>
                <text x="215" y="34" textAnchor="middle" fontSize="26" fontWeight="800" fill="#64748b">=</text>
                <rect
                  ref={askPart2 ? undefined : splitSlotRef}
                  x="242"
                  y="8"
                  width="44"
                  height="36"
                  rx="10"
                  fill={targetFill(!askPart2)}
                  stroke={targetStroke(!askPart2, "#10b981")}
                  strokeWidth="2.5"
                />
                <text x="264" y="33" textAnchor="middle" fontSize="24" fontWeight="900" fill={targetTextFill(!askPart2, "#059669")}>{resText}</text>

                {/* V-split under b */}
                <line x1="165" y1="42" x2="132" y2="74" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="165" y1="42" x2="198" y2="74" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
                <rect x="114" y="74" width="36" height="30" rx="8" fill="#ffffff" stroke="#10b981" strokeWidth="2" />
                <text x="132" y="95" textAnchor="middle" fontSize="20" fontWeight="900" fill="#0f172a">{sh.part1}</text>
                <rect
                  ref={askPart2 ? splitSlotRef : undefined}
                  x="180"
                  y="74"
                  width="36"
                  height="30"
                  rx="8"
                  fill={targetFill(askPart2)}
                  stroke={targetStroke(askPart2, "#f59e0b")}
                  strokeWidth="2"
                />
                <text x="198" y="95" textAnchor="middle" fontSize="20" fontWeight="900" fill={targetTextFill(askPart2, "#b45309")}>{p2Text}</text>

                {/* Curved arc connecting a and part1 to make 10 */}
                <path d="M 65 44 L 65 124 L 132 124 L 132 106" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="80" y="111" width="36" height="24" rx="12" fill="#10b981" />
                <text x="98" y="128" textAnchor="middle" fontSize="15" fontWeight="900" fill="#ffffff">10</text>
              </svg>
            ) : isBreakTen ? (
              <svg viewBox="0 0 320 145" className="w-72 sm:w-80 max-w-full h-auto">
                {/* Top equation: a - b = ? */}
                <text x="85" y="34" textAnchor="middle" fontSize="30" fontWeight="900" fill="#0f172a">{sh.a}</text>
                <text x="135" y="34" textAnchor="middle" fontSize="26" fontWeight="800" fill="#64748b">-</text>
                <text x="185" y="34" textAnchor="middle" fontSize="30" fontWeight="900" fill="#0f172a">{sh.b}</text>
                <text x="225" y="34" textAnchor="middle" fontSize="26" fontWeight="800" fill="#64748b">=</text>
                <rect ref={splitSlotRef} x="248" y="8" width="44" height="36" rx="10" fill={targetFill(true)} stroke={targetStroke(true, "#10b981")} strokeWidth="2.5" />
                <text x="270" y="33" textAnchor="middle" fontSize="24" fontWeight="900" fill={targetTextFill(true, "#059669")}>{resText}</text>

                {/* V-split under a -> part2 (ones) & 10 */}
                <line x1="85" y1="42" x2="54" y2="74" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="85" y1="42" x2="116" y2="74" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
                <rect x="36" y="74" width="36" height="30" rx="8" fill="#ffffff" stroke="#f59e0b" strokeWidth="2" />
                <text x="54" y="95" textAnchor="middle" fontSize="20" fontWeight="900" fill="#b45309">{sh.part2}</text>
                <rect x="98" y="74" width="36" height="30" rx="8" fill="#ffffff" stroke="#0ea5e9" strokeWidth="2" />
                <text x="116" y="95" textAnchor="middle" fontSize="20" fontWeight="900" fill="#0369a1">10</text>

                {/* Connect 10 and b -> step1 */}
                <path d="M 116 106 L 116 124 L 185 124 L 185 44" fill="none" stroke="#0ea5e9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="133" y="111" width="34" height="24" rx="12" fill="#0ea5e9" />
                <text x="150" y="128" textAnchor="middle" fontSize="15" fontWeight="900" fill="#ffffff">{sh.step1}</text>
              </svg>
            ) : (
              <svg viewBox="0 0 320 145" className="w-72 sm:w-80 max-w-full h-auto">
                {/* Flat ten: a - b = ? */}
                <text x="65" y="34" textAnchor="middle" fontSize="30" fontWeight="900" fill="#0f172a">{sh.a}</text>
                <text x="115" y="34" textAnchor="middle" fontSize="26" fontWeight="800" fill="#64748b">-</text>
                <text x="165" y="34" textAnchor="middle" fontSize="30" fontWeight="900" fill="#0f172a">{sh.b}</text>
                <text x="215" y="34" textAnchor="middle" fontSize="26" fontWeight="800" fill="#64748b">=</text>
                <rect ref={splitSlotRef} x="242" y="8" width="44" height="36" rx="10" fill={targetFill(true)} stroke={targetStroke(true, "#10b981")} strokeWidth="2.5" />
                <text x="264" y="33" textAnchor="middle" fontSize="24" fontWeight="900" fill={targetTextFill(true, "#059669")}>{resText}</text>

                {/* V-split under b */}
                <line x1="165" y1="42" x2="132" y2="74" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="165" y1="42" x2="198" y2="74" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
                <rect x="114" y="74" width="36" height="30" rx="8" fill="#ffffff" stroke="#10b981" strokeWidth="2" />
                <text x="132" y="95" textAnchor="middle" fontSize="20" fontWeight="900" fill="#0f172a">{sh.part1}</text>
                <rect x="180" y="74" width="36" height="30" rx="8" fill="#ffffff" stroke="#f59e0b" strokeWidth="2" />
                <text x="198" y="95" textAnchor="middle" fontSize="20" fontWeight="900" fill="#b45309">{sh.part2}</text>

                {/* Connect a and part1 -> 10 */}
                <path d="M 65 44 L 65 124 L 132 124 L 132 106" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="80" y="111" width="36" height="24" rx="12" fill="#10b981" />
                <text x="98" y="128" textAnchor="middle" fontSize="15" fontWeight="900" fill="#ffffff">10</text>
              </svg>
            )}

            <div className="text-xs sm:text-sm font-extrabold text-emerald-800">
              {isMakeTen
                ? `第一步：${sh.a} + ${sh.part1} = 10  →  第二步：10 + ${p2Text} = ${resText}`
                : isBreakTen
                  ? `第一步：10 - ${sh.b} = ${sh.step1}  →  第二步：${sh.step1} + ${sh.part2} = ${resText}`
                  : `第一步：${sh.a} - ${sh.part1} = 10  →  第二步：10 - ${sh.part2} = ${resText}`}
            </div>
          </div>
        );
      })()}
      {question.visual_hint && question.a !== undefined && question.b !== undefined && (
        question.mode === "div_share" ? (() => {
          const itemEmoji = question.emoji || "🍎";
          const perChild = Number(question.answer) || 0;
          const showShare = divSettled && perChild > 0;
          const isFlying = divFlyItems.length > 0;
          return (
            <>
              <div className="flex flex-col items-center gap-2 bg-cyan-50 border-2 border-cyan-200 px-3.5 py-2.5 sm:px-5 sm:py-3 rounded-2xl mb-1 sm:mb-2">
                {!showShare && (
                  <div className="flex flex-wrap gap-1 justify-center max-w-xs sm:max-w-sm">
                    {Array.from({ length: question.a }).map((_, i) => (
                      <span
                        key={i}
                        ref={(el) => {
                          divItemRefs.current[i] = el;
                        }}
                        className={`text-base sm:text-xl leading-none transition-opacity ${
                          isFlying ? "opacity-0" : "opacity-100"
                        }`}
                      >
                        {itemEmoji}
                      </span>
                    ))}
                  </div>
                )}

                {!showShare ? (
                  <div className="flex flex-wrap justify-center gap-2.5 sm:gap-3">
                    {Array.from({ length: question.b }).map((_, i) => {
                      const cnt = divKidCounts[i] || 0;
                      return (
                        <div
                          key={i}
                          ref={(el) => {
                            divBasketRefs.current[i] = el;
                          }}
                          className={`relative w-11 h-10 sm:w-12 sm:h-11 rounded-xl border-2 flex items-center justify-center text-2xl sm:text-3xl leading-none transition-colors ${
                            cnt > 0
                              ? "bg-emerald-50 border-emerald-400"
                              : "bg-white border-dashed border-cyan-300"
                          }`}
                        >
                          {KID_AVATARS[i % KID_AVATARS.length]}
                          {cnt > 0 && (
                            <span className="absolute -top-2 -right-2 min-w-[20px] h-5 px-1 rounded-full bg-emerald-500 text-white text-[11px] font-extrabold flex items-center justify-center shadow ring-2 ring-white">
                              {cnt}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1.5">
                    {Array.from({ length: question.b }).map((_, i) => (
                      <div
                        key={i}
                        style={{ animationDelay: `${i * 45}ms` }}
                        className="animate-[puzzle-pop-in_260ms_ease-out_both] inline-flex items-center justify-center gap-3 px-3.5 py-1 rounded-xl bg-emerald-50 border-2 border-emerald-400 text-emerald-800 shadow-2xs"
                      >
                        <span className="text-xl sm:text-2xl leading-none shrink-0">
                          {KID_AVATARS[i % KID_AVATARS.length]}
                        </span>
                        <span className="flex items-center gap-1 text-base sm:text-lg font-extrabold leading-none">
                          {perChild <= 6 ? (
                            Array.from({ length: perChild }).map((__, k) => (
                              <span
                                key={k}
                                style={{ animationDelay: `${i * 45 + k * 35}ms` }}
                                className="animate-[puzzle-pop-in_220ms_ease-out_both]"
                              >
                                {itemEmoji}
                              </span>
                            ))
                          ) : (
                            <span>{itemEmoji} × {perChild}</span>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {isFlying && !divSettled &&
                divFlyItems.map((it) => (
                  <span
                    key={it.id}
                    style={{
                      left: `${it.startX}px`,
                      top: `${it.startY}px`,
                      animation: `div-fly-to-kid ${DIV_SHARE_FLY_MS}ms cubic-bezier(0.22, 1, 0.36, 1) ${it.delay}ms both`,
                      ["--dx" as string]: `${it.dx}px`,
                      ["--dy" as string]: `${it.dy}px`,
                    }}
                    className="fixed z-40 pointer-events-none text-base sm:text-xl leading-none"
                  >
                    {itemEmoji}
                  </span>
                ))}
            </>
          );
        })() : question.op === "-" ? (
          <div className="flex items-center gap-2.5 flex-wrap justify-center bg-rose-50 px-6 py-3.5 rounded-2xl mb-5">
            <span className="text-3xl sm:text-4xl">{"🍎".repeat(Math.max(0, question.a - question.b))}</span>
            <div className="flex gap-1.5 px-3 py-1.5 rounded-xl border-2 border-dashed border-rose-400 bg-white/80">
              {Array.from({ length: question.b }).map((_, i) => (
                <span key={i} className="text-3xl sm:text-4xl relative inline-flex items-center justify-center">
                  <span className="opacity-40 grayscale">🍎</span>
                  <span className="absolute inset-0 flex items-center justify-center text-rose-600 font-extrabold text-2xl">✕</span>
                </span>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3.5 flex-wrap justify-center bg-sky-50 px-6 py-3.5 rounded-2xl mb-5">
            <span className="text-3xl sm:text-4xl">{"🍎".repeat(question.a)}</span>
            <span className="font-black text-2xl sm:text-3xl text-sky-600">+</span>
            <span className="text-3xl sm:text-4xl">{"🍏".repeat(question.b)}</span>
          </div>
        )
      )}
    </div>
  );

  const answers = allowKeypad ? (
    <div className="w-full max-w-[260px] shrink-0 mx-auto md:mx-0">
      <div className="grid grid-cols-3 gap-2.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button
            key={n}
            disabled={isKeypadLocked}
            onClick={() => setKeypadValue((v) => (v.length < 3 ? v + String(n) : v))}
            className="h-13 sm:h-14 rounded-2xl border-b-4 border-sky-700 bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-2xl shadow-sm active:scale-95 transition-transform disabled:opacity-50"
          >
            {n}
          </button>
        ))}
        <button
          disabled={isKeypadLocked}
          onClick={() => setKeypadValue((v) => v.slice(0, -1))}
          className="h-13 sm:h-14 rounded-2xl border-b-4 border-slate-300 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold flex items-center justify-center active:scale-95 transition-transform disabled:opacity-50"
        >
          <Delete className="w-6 h-6" />
        </button>
        <button
          disabled={isKeypadLocked}
          onClick={() => setKeypadValue((v) => (v.length < 3 ? v + "0" : v))}
          className="h-13 sm:h-14 rounded-2xl border-b-4 border-sky-700 bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-2xl shadow-sm active:scale-95 transition-transform disabled:opacity-50"
        >
          0
        </button>
        <button
          disabled={isKeypadLocked || !keypadValue}
          onClick={() => {
            onAnswer(keypadValue);
            if (wrongAttempts && String(keypadValue).trim() !== String(question.answer)) {
              setKeypadValue("");
            }
          }}
          className="h-13 sm:h-14 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-lg sm:text-xl shadow-sm active:scale-95 transition-transform disabled:opacity-50"
        >
          确定
        </button>
      </div>
    </div>
  ) : question.options ? (
    <div
      className={
        question.options.length === 3
          ? "grid grid-cols-3 gap-4 w-full max-w-2xl mx-auto"
          : question.options.length === 4 && question.options.every((o) => String(o).length <= 6)
            ? "grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5 w-full max-w-4xl mx-auto"
            : "grid grid-cols-2 gap-4 sm:gap-5 w-full max-w-2xl mx-auto"
      }
    >
      {question.options.map((opt) => {
        const isAnswer = String(opt) === String(question.answer);
        const isSelected = selectedOption !== null && selectedOption !== undefined && String(opt) === String(selectedOption);
        const isRetryMode = wrongAttempts !== undefined;
        const isDone = isRetryMode ? feedback === "correct" : feedback !== null;
        const isWrongTried = isRetryMode
          ? wrongAttempts.some((w) => String(w) === String(opt))
          : feedback !== null && isSelected && !isAnswer;
        let btnClass = "bg-sky-500 hover:bg-sky-600 text-white";
        let badge: string | null = null;
        if (isDone && isAnswer) {
          btnClass = "bg-emerald-500 text-white ring-4 ring-emerald-200";
          badge = "✓";
        } else if (isWrongTried) {
          btnClass = "bg-rose-500 text-white ring-4 ring-rose-200 opacity-85";
          badge = "✕";
        } else if (isDone) {
          btnClass = hasFlySlot
            ? "bg-slate-100 text-slate-400 opacity-30 scale-95 shadow-none"
            : "bg-sky-200 text-sky-900/50";
        }
        return (
          <button
            key={String(opt)}
            disabled={isDone || isWrongTried || Boolean(flyState)}
            onClick={(e) => {
              const targetRef = question.split_hint ? splitSlotRef.current : blankSlotRef.current;
              if (hasFlySlot && isAnswer && targetRef) {
                triggerFly(String(opt), e.currentTarget, targetRef, 650, () => {
                  setSlotRevealed(true);
                });
              }
              onAnswer(opt);
            }}
            className={`h-20 sm:h-24 px-4 rounded-2xl border-b-4 font-extrabold shadow-md active:scale-95 transition-[background-color,color,border-color,box-shadow,opacity,scale] duration-500 flex items-center justify-center gap-2 ${
              isDone && isAnswer
                ? `${btnClass} border-emerald-700`
                : isWrongTried
                  ? `${btnClass} border-rose-700`
                  : isDone
                    ? `${btnClass} border-transparent`
                    : `${btnClass} border-sky-700`
            }`}
          >
            {COMPARE_OPTION_META[String(opt)] ? (
              <div className="flex flex-col items-center leading-tight">
                <span className="text-2xl sm:text-3xl font-black">{opt}</span>
                <span className="text-[11px] sm:text-xs font-bold opacity-90 mt-0.5">
                  {COMPARE_OPTION_META[String(opt)].label} · {COMPARE_OPTION_META[String(opt)].hint}
                </span>
              </div>
            ) : (
              <span className="text-3xl sm:text-4xl">{opt}</span>
            )}
            {badge && <span className="text-2xl sm:text-3xl">{badge}</span>}
          </button>
        );
      })}
    </div>
  ) : null;

  return (
    <>
      <FlyToSlotOverlay flyState={flyState} durationMs={650} landedScale={1.1}>
        {(val) => (
          <div className="min-w-[76px] sm:min-w-[100px] h-16 sm:h-20 px-4 rounded-2xl bg-emerald-500 text-white border-2 border-white shadow-2xl flex items-center justify-center text-3xl sm:text-4xl font-black">
            {val}
          </div>
        )}
      </FlyToSlotOverlay>
      {allowKeypad ? (
        <QuizSections
          question={(
            <div className="w-full flex flex-col md:flex-row items-center justify-center gap-6 md:gap-10 lg:gap-14">
              <div className="w-full md:w-auto flex flex-col items-center">{prompt}</div>
              {answers}
            </div>
          )}
        />
      ) : (
        <QuizSections question={prompt} answer={answers} />
      )}
    </>
  );
}
