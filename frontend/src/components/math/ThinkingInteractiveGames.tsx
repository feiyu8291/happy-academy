import { useEffect, useRef, useState } from "react";
import { RotateCcw, Volume2 } from "lucide-react";
import type { MathQuestion } from "../../types";
import { playSpeech } from "../../utils/audio";
import { PuzzleTargetPreview, ThinkingSvgShape } from "./ThinkingSvgShapes";
import { CompareSymbolGame } from "./CompareSymbolGame";
import { ThinkingMobiGames } from "./ThinkingMobiGames";

const PUZZLE_FIREWORKS = [
  { fx: "0px", fy: "-106px", color: "#f59e0b", symbol: "★", size: "text-xl", delay: "0ms" },
  { fx: "56px", fy: "-92px", color: "#fb7185", symbol: "●", size: "text-sm", delay: "40ms" },
  { fx: "98px", fy: "-52px", color: "#38bdf8", symbol: "✦", size: "text-lg", delay: "20ms" },
  { fx: "110px", fy: "0px", color: "#34d399", symbol: "★", size: "text-base", delay: "60ms" },
  { fx: "96px", fy: "56px", color: "#a78bfa", symbol: "●", size: "text-sm", delay: "30ms" },
  { fx: "52px", fy: "96px", color: "#fbbf24", symbol: "✦", size: "text-xl", delay: "70ms" },
  { fx: "0px", fy: "108px", color: "#fb7185", symbol: "★", size: "text-base", delay: "50ms" },
  { fx: "-56px", fy: "92px", color: "#38bdf8", symbol: "●", size: "text-sm", delay: "20ms" },
  { fx: "-98px", fy: "52px", color: "#f59e0b", symbol: "✦", size: "text-xl", delay: "60ms" },
  { fx: "-110px", fy: "0px", color: "#34d399", symbol: "★", size: "text-base", delay: "10ms" },
  { fx: "-96px", fy: "-56px", color: "#a78bfa", symbol: "●", size: "text-sm", delay: "50ms" },
  { fx: "-52px", fy: "-96px", color: "#fb7185", symbol: "✦", size: "text-lg", delay: "30ms" },
];

interface Props {
  question: MathQuestion;
  feedback: "correct" | "wrong" | null;
  selectedOption?: number | string | null;
  wrongAttempts?: (number | string)[];
  onAnswer: (chosen: number | string) => void;
}

export function isDirectStatChartPick(q: {
  thinking_kind?: string;
  thinking_data?: Record<string, any>;
  answer?: unknown;
}): boolean {
  if (q.thinking_kind !== "stat_chart") return false;
  const stats = (q.thinking_data?.stats || []) as { emoji: string; label: string }[];
  return stats.some((s) => `${s.emoji} ${s.label}` === String(q.answer));
}

const MOBI_OWN_ANSWER_KINDS = new Set([
  "triple_compare",
  "paper_cut_unfold",
  "cycle_fill_mid",
  "grid_cipher",
  "grid_missing_num",
  "grid_row_col_flower",
  "grid_coord_locate",
]);

export function hasThinkingOwnAnswer(q: {
  thinking_kind?: string;
  thinking_data?: Record<string, any>;
  answer?: unknown;
}): boolean {
  if (!q.thinking_kind) return false;
  if (q.thinking_kind === "spatial_grid") return true;
  if (q.thinking_kind === "svg_compare" && q.thinking_data?.subtype === "symbol") return true;
  if (q.thinking_kind === "sequence_logic" && q.thinking_data?.subtype === "period") return true;
  if (isDirectStatChartPick(q)) return true;
  return MOBI_OWN_ANSWER_KINDS.has(q.thinking_kind);
}

export function ThinkingInteractiveGames({ question, feedback, selectedOption, wrongAttempts, onAnswer }: Props) {
  const kind = question.thinking_kind;
  const data = (question.thinking_data || {}) as Record<string, any>;

  // Puzzle fly-in animation state
  const puzzleDropRef = useRef<HTMLDivElement | null>(null);
  const puzzleCardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [puzzleFly, setPuzzleFly] = useState<{
    shape: string;
    color: string;
    x: number;
    y: number;
    landed: boolean;
  } | null>(null);
  const [puzzleCompleted, setPuzzleCompleted] = useState(false);

  // Period fly-in state
  const periodSlotRef = useRef<HTMLDivElement | null>(null);
  const [periodFly, setPeriodFly] = useState<{
    symbol: string;
    x: number;
    y: number;
    landed: boolean;
  } | null>(null);
  const [periodSolved, setPeriodSolved] = useState(false);

  // Schulte Grid state
  const [nextSchulte, setNextSchulte] = useState(1);
  const [startMs, setStartMs] = useState<number>(() => Date.now());
  const [elapsedSec, setElapsedSec] = useState(0);

  // Maze Grid state
  const [mazePos, setMazePos] = useState<[number, number]>(data.start || [0, 0]);
  const [mazeTrail, setMazeTrail] = useState<string[]>(() => {
    const s = data.start || [0, 0];
    return [`${s[0]},${s[1]}`];
  });

  // Mini Sudoku state
  const [sudokuBoard, setSudokuBoard] = useState<(number | null)[][]>(() =>
    Array.isArray(data.puzzle) ? data.puzzle.map((row: (number | null)[]) => [...row]) : []
  );
  const [activeCell, setActiveCell] = useState<[number, number] | null>(null);

  useEffect(() => {
    setPuzzleFly(null);
    setPuzzleCompleted(false);
    setPeriodFly(null);
    setPeriodSolved(false);
    setNextSchulte(1);
    setStartMs(Date.now());
    setElapsedSec(0);
    const s = data.start || [0, 0];
    setMazePos(s);
    setMazeTrail([`${s[0]},${s[1]}`]);
    if (Array.isArray(data.puzzle)) {
      setSudokuBoard(data.puzzle.map((row: (number | null)[]) => [...row]));
    }
    setActiveCell(null);
  }, [question.item_key]);

  useEffect(() => {
    if (kind !== "schulte_grid" || feedback !== null) return;
    const t = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startMs) / 1000));
    }, 500);
    return () => clearInterval(t);
  }, [kind, startMs, feedback]);

  useEffect(() => {
    if (kind !== "maze_grid" || feedback !== null) return;
    const size = data.size as number;
    const walls = new Set(((data.walls as [number, number][]) || []).map(([r, c]) => `${r},${c}`));
    const goal = (data.goal as [number, number]) || [0, 0];

    const onKeyDown = (e: KeyboardEvent) => {
      const delta: Record<string, [number, number]> = {
        ArrowUp: [-1, 0],
        ArrowDown: [1, 0],
        ArrowLeft: [0, -1],
        ArrowRight: [0, 1],
      };
      const d = delta[e.key];
      if (!d) return;
      e.preventDefault();
      const nr = mazePos[0] + d[0];
      const nc = mazePos[1] + d[1];
      if (nr < 0 || nr >= size || nc < 0 || nc >= size || walls.has(`${nr},${nc}`)) return;
      setMazePos([nr, nc]);
      setMazeTrail((t) => (t.includes(`${nr},${nc}`) ? t : [...t, `${nr},${nc}`]));
      if (nr === goal[0] && nc === goal[1]) {
        onAnswer("GOAL");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [kind, feedback, mazePos, data.size, data.walls, data.goal]);

  // 1. SVG 图形选择 / 分类选择
  if (kind === "svg_pick" || kind === "classify_pick") {
    const cards = (kind === "svg_pick" ? data.cards : data.items) as any[];
    const hasPuzzle = kind === "svg_pick" && Boolean(data.puzzle_target);
    const isPuzzleSolved = hasPuzzle && !puzzleFly && (puzzleCompleted || feedback === "correct");

    const handleCardClick = (item: any) => {
      const isAnswer = String(item.id) === String(question.answer);
      if (hasPuzzle && isAnswer && puzzleDropRef.current && puzzleCardRefs.current[String(item.id)]) {
        const srcRect = puzzleCardRefs.current[String(item.id)]!.getBoundingClientRect();
        const dstRect = puzzleDropRef.current.getBoundingClientRect();
        const fromX = srcRect.left + srcRect.width / 2;
        const fromY = srcRect.top + srcRect.height / 2;
        const toX = dstRect.left + dstRect.width / 2;
        const toY = dstRect.top + dstRect.height / 2;
        setPuzzleCompleted(false);
        setPuzzleFly({ shape: item.shape, color: item.color, x: fromX, y: fromY, landed: false });
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setPuzzleFly((prev) => (prev ? { ...prev, x: toX, y: toY, landed: true } : null));
          });
        });
        window.setTimeout(() => {
          setPuzzleCompleted(true);
          setPuzzleFly(null);
        }, 900);
      }
      onAnswer(item.id);
    };

    return (
      <div className="w-full flex flex-col items-center relative">
        {hasPuzzle && (
          <div ref={puzzleDropRef} className="relative flex flex-col items-center mb-1">
            <PuzzleTargetPreview target={data.puzzle_target} completed={isPuzzleSolved} />
            {isPuzzleSolved && (
              <div className="pointer-events-none absolute inset-0 overflow-visible">
                {PUZZLE_FIREWORKS.map((fw, idx) => (
                  <span
                    key={idx}
                    className={`absolute left-1/2 top-1/2 font-black select-none ${fw.size}`}
                    style={
                      {
                        color: fw.color,
                        "--fx": fw.fx,
                        "--fy": fw.fy,
                        animation: `puzzle-firework-burst 950ms cubic-bezier(0.16, 1, 0.3, 1) ${fw.delay} forwards`,
                      } as React.CSSProperties
                    }
                  >
                    {fw.symbol}
                  </span>
                ))}
              </div>
            )}
            <div
              className={`absolute top-1 -right-2 sm:top-1/2 sm:right-auto sm:left-full sm:ml-4 sm:-translate-y-1/2 z-10 pointer-events-none ${
                isPuzzleSolved ? "opacity-100" : "opacity-0 scale-75 transition-all duration-200"
              }`}
              style={
                isPuzzleSolved
                  ? { animation: "puzzle-pop-in 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards" }
                  : undefined
              }
            >
              <span className="inline-flex items-center gap-1.5 text-sm sm:text-base font-black text-amber-800 bg-gradient-to-r from-amber-50 via-yellow-50 to-emerald-50 border-2 border-amber-400 px-4 py-2 rounded-2xl shadow-lg whitespace-nowrap">
                ✨ 太棒啦！拼好啦！
              </span>
            </div>
          </div>
        )}

        {puzzleFly && (
          <div
            className="fixed z-50 pointer-events-none transition-all duration-[900ms] ease-in-out"
            style={{
              left: puzzleFly.x,
              top: puzzleFly.y,
              transform: `translate(-50%, -50%) scale(${puzzleFly.landed ? 1.15 : 1})`,
              opacity: puzzleFly.landed ? 0.95 : 1,
            }}
          >
            <ThinkingSvgShape shape={puzzleFly.shape} color={puzzleFly.color} size={68} />
          </div>
        )}

        <div
          className={
            hasPuzzle
              ? cards.length <= 2
                ? "grid grid-cols-2 gap-4 w-full max-w-sm mt-2"
                : "grid grid-cols-4 gap-3 sm:gap-4 w-full max-w-2xl mt-2"
              : "grid grid-cols-2 gap-4 sm:gap-5 w-full max-w-2xl mt-1"
          }
        >
          {cards.map((item) => {
            const isAnswer = String(item.id) === String(question.answer);
            const isSelected = selectedOption !== null && selectedOption !== undefined && String(item.id) === String(selectedOption);
            const isRetryMode = wrongAttempts !== undefined;
            const isDone = isRetryMode ? feedback === "correct" : feedback !== null;
            const isWrongTried = isRetryMode
              ? wrongAttempts.some((w) => String(w) === String(item.id))
              : feedback !== null && isSelected && !isAnswer;
            let cardClass = "bg-sky-50 hover:bg-sky-100 border-sky-200";
            let badge: string | null = null;
            if (isDone && isAnswer) {
              cardClass = hasPuzzle
                ? "bg-emerald-50 border-emerald-500 ring-4 ring-emerald-200 transition-all duration-500"
                : "bg-emerald-50 border-emerald-500 ring-4 ring-emerald-200";
              badge = "✓";
            } else if (isWrongTried) {
              cardClass = "bg-rose-50 border-rose-500 ring-4 ring-rose-200 opacity-85";
              badge = "✕";
            } else if (isDone) {
              cardClass = hasPuzzle
                ? "bg-slate-50 border-slate-200 opacity-0 scale-90 pointer-events-none transition-all duration-700"
                : "bg-slate-50 border-slate-200 opacity-60";
            }
            return (
              <button
                key={item.id}
                ref={(el) => {
                  puzzleCardRefs.current[String(item.id)] = el;
                }}
                disabled={isDone || isWrongTried}
                onClick={() => handleCardClick(item)}
                className={`relative rounded-2xl border-2 flex flex-col items-center justify-center active:scale-95 transition-all ${
                  hasPuzzle ? "p-3 min-h-[92px] sm:min-h-[104px]" : "p-5 min-h-[136px]"
                } ${cardClass}`}
              >
                {badge && (
                  <span
                    className={`absolute ${hasPuzzle ? "top-1.5 right-2 text-base" : "top-2 right-3 text-xl"} font-extrabold ${
                      badge === "✓" ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {badge}
                  </span>
                )}
                {kind === "svg_pick" ? (
                  <ThinkingSvgShape
                    shape={item.shape}
                    color={item.color}
                    showAxis={Boolean(data.show_axis)}
                    size={hasPuzzle ? 56 : 86}
                  />
                ) : (
                  <>
                    <span className="text-5xl mb-1">{item.emoji}</span>
                    <span className="text-base font-extrabold text-slate-700">{item.label}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 2. 守恒 / 数的比较 / 测量对比
  if (kind === "svg_compare") {
    const sub = data.subtype;
    return (
      <div className="w-full max-w-2xl mb-4">
        {sub === "quantity" && (
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-3 flex flex-wrap gap-1 justify-center items-center min-h-[100px]">
              {Array.from({ length: data.left_count }).map((_, i) => (
                <span key={i} className="text-2xl">{data.emoji}</span>
              ))}
            </div>
            <div className="bg-sky-50 border-2 border-sky-200 rounded-2xl p-4 flex flex-wrap gap-3 justify-around items-center min-h-[100px]">
              {Array.from({ length: data.right_count }).map((_, i) => (
                <span key={i} className="text-2xl">{data.emoji}</span>
              ))}
            </div>
          </div>
        )}
        {sub === "area" && (
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-4 flex items-center justify-center">
              <div className="grid grid-cols-2 gap-0.5">
                {Array.from({ length: (data.left_blocks as number) || 4 }).map((_, i) => (
                  <div key={i} className="w-9 h-9 bg-emerald-400 border-2 border-slate-700 rounded-sm" />
                ))}
              </div>
            </div>
            <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-4 flex items-center justify-center gap-2 flex-wrap">
              {Array.from({ length: (data.right_blocks as number) || 4 }).map((_, i) => (
                <div key={i} className="w-9 h-9 bg-emerald-400 border-2 border-slate-700 rounded-sm" />
              ))}
            </div>
          </div>
        )}
        {sub === "volume" &&
          (data.mode === "same_cups" ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-amber-50/70 border-2 border-amber-200 rounded-2xl p-3 flex flex-col items-center justify-end h-32">
                <div className="w-14 h-20 border-2 border-slate-700 border-t-0 rounded-b-lg flex items-end overflow-hidden bg-white">
                  <div className="w-full bg-orange-400" style={{ height: `${data.left_pct}%` }} />
                </div>
                <span className="text-xs font-bold text-slate-500 mt-1">左杯</span>
              </div>
              <div className="bg-sky-50/70 border-2 border-sky-200 rounded-2xl p-3 flex flex-col items-center justify-end h-32">
                <div className="w-14 h-20 border-2 border-slate-700 border-t-0 rounded-b-lg flex items-end overflow-hidden bg-white">
                  <div className="w-full bg-orange-400" style={{ height: `${data.right_pct}%` }} />
                </div>
                <span className="text-xs font-bold text-slate-500 mt-1">右杯</span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-amber-50/70 border-2 border-amber-200 rounded-2xl p-3 flex flex-col items-center justify-end h-32">
                <div className="w-20 h-14 border-2 border-slate-700 border-t-0 rounded-b-lg flex items-end overflow-hidden bg-white">
                  <div className="w-full h-10 bg-orange-400" />
                </div>
                <span className="text-xs font-bold text-slate-500 mt-1">矮胖杯</span>
              </div>
              <div className="bg-sky-50/70 border-2 border-sky-200 rounded-2xl p-3 flex flex-col items-center justify-end h-32">
                <div className="w-10 h-22 border-2 border-slate-700 border-t-0 rounded-b-lg flex items-end overflow-hidden bg-white">
                  <div className="w-full h-20 bg-orange-400" />
                </div>
                <span className="text-xs font-bold text-slate-500 mt-1">高瘦杯</span>
              </div>
            </div>
          ))}
        {sub === "symbol" && (
          <CompareSymbolGame
            leftNode={
              <>
                <div className="text-4xl font-extrabold text-sky-700">{data.a}</div>
                <div className="text-lg tracking-widest mt-1">{"🍎".repeat(data.a)}</div>
              </>
            }
            rightNode={
              <>
                <div className="text-4xl font-extrabold text-emerald-700">{data.b}</div>
                <div className="text-lg tracking-widest mt-1">{"🍏".repeat(data.b)}</div>
              </>
            }
            leftVal={data.a}
            rightVal={data.b}
            options={question.options || [">", "<", "="]}
            answer={String(question.answer)}
            feedback={feedback}
            wrongAttempts={wrongAttempts}
            onAnswer={onAnswer}
          />
        )}
        {sub === "measure_len" && (
          <div className="bg-amber-50 rounded-2xl p-4 border-2 border-amber-200 flex flex-col items-center gap-2">
            <div className="h-7 bg-amber-400 border-2 border-slate-700 rounded-r-full flex items-center px-3 text-xs font-bold text-slate-800" style={{ width: `${data.units * 40}px` }}>
              {(data.item_label as string) || "✏️ 铅笔"}
            </div>
            <div className="flex gap-1">
              {Array.from({ length: data.units }).map((_, i) => (
                <div key={i} className="w-9 h-5 bg-sky-200 border border-sky-500 rounded text-[11px] font-bold flex items-center justify-center text-sky-800">
                  {(data.unit_emoji as string) || "📎"}{i + 1}
                </div>
              ))}
            </div>
          </div>
        )}
        {sub === "measure_offset" && (
          <div className="bg-amber-50 rounded-2xl p-4 border-2 border-amber-200 flex flex-col items-center gap-1.5 overflow-x-auto">
            <div className="flex items-center w-full justify-start" style={{ paddingLeft: `${(data.start_cm as number) * 32}px` }}>
              <div
                className="h-6 bg-emerald-400 border-2 border-slate-700 rounded-full flex items-center justify-center text-xs font-bold text-slate-900"
                style={{ width: `${((data.end_cm as number) - (data.start_cm as number)) * 32}px` }}
              >
                {(data.item_label as string) || "✏️"}
              </div>
            </div>
            <div className="flex border-t-2 border-slate-700 pt-1">
              {Array.from({ length: (data.max_cm as number) + 1 }).map((_, cm) => (
                <div key={cm} className="w-8 text-center text-[11px] font-extrabold text-slate-600 border-l border-slate-400">
                  {cm}
                </div>
              ))}
            </div>
          </div>
        )}
        {sub === "step_compare" && (
          <div className="bg-emerald-50 rounded-2xl p-4 border-2 border-emerald-200 flex items-center justify-around text-center">
            <div>
              <div className="text-4xl">{(data.big_emoji as string) || "🐘"}</div>
              <div className="text-xs font-bold text-slate-600 mt-1">{(data.big_label as string) || "步子大"}</div>
            </div>
            <div className="text-sm font-extrabold text-emerald-700">{(data.task_label as string) || "走同一段路 🏁"}</div>
            <div>
              <div className="text-4xl">{(data.small_emoji as string) || "🐥"}</div>
              <div className="text-xs font-bold text-slate-600 mt-1">{(data.small_label as string) || "步子小"}</div>
            </div>
          </div>
        )}
        {sub === "tree_symbol" && (
          <div className="grid grid-cols-2 gap-4">
            {[
              { emoji: data.left_emoji as string, name: data.left_name as string, count: data.left_count as number },
              { emoji: data.right_emoji as string, name: data.right_name as string, count: data.right_count as number },
            ].map((tree, idx) => (
              <div
                key={idx}
                className="bg-emerald-50/80 border-2 border-emerald-200 rounded-2xl p-3 flex flex-col items-center"
              >
                <div className="w-28 h-24 rounded-full bg-emerald-400/90 border-2 border-emerald-600 flex flex-wrap items-center justify-center gap-1 p-2 shadow-inner">
                  {Array.from({ length: tree.count }).map((_, i) => (
                    <span key={i} className="text-xl leading-none">{tree.emoji}</span>
                  ))}
                </div>
                <div className="w-4 h-5 bg-amber-700 rounded-b" />
                <span className="text-xs font-extrabold text-slate-600 mt-1">{tree.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 3. 统计柱状图
  if (kind === "stat_chart") {
    const stats = data.stats as { emoji: string; label: string; count: number }[];
    const canPickColumn = isDirectStatChartPick(question);
    const isRetryMode = wrongAttempts !== undefined;
    const isDone = isRetryMode ? feedback === "correct" : feedback !== null;

    return (
      <div className="w-full max-w-2xl mb-4">
        {canPickColumn && (
          <p className="text-xs sm:text-sm font-extrabold text-sky-600 text-center mb-2">
            👆 直接点击图上对应的物品柱子作答！
          </p>
        )}
        <div className="w-full bg-sky-50 border-2 border-sky-100 rounded-3xl px-5 pt-6 pb-4 grid grid-cols-3 gap-4 items-end min-h-[236px]">
          {stats.map((s) => {
            const val = `${s.emoji} ${s.label}`;
            const isAnswer = val === String(question.answer);
            const isSelected = selectedOption !== null && selectedOption !== undefined && String(selectedOption) === val;
            const isWrongTried = isRetryMode
              ? wrongAttempts.some((w) => String(w) === val)
              : feedback !== null && isSelected && !isAnswer;

            if (!canPickColumn) {
              return (
                <div key={s.label} className="flex flex-col items-center gap-1">
                  <span className="text-xs font-extrabold text-sky-700">{s.count}</span>
                  <div className="flex flex-col-reverse gap-1">
                    {Array.from({ length: s.count }).map((_, i) => (
                      <div key={i} className="w-10 h-4 bg-sky-400 rounded-md border border-sky-500" />
                    ))}
                  </div>
                  <span className="text-xl mt-1">{s.emoji}</span>
                  <span className="text-xs font-bold text-slate-600">{s.label}</span>
                </div>
              );
            }

            let colCls = "bg-white/80 border-sky-200 hover:bg-white hover:border-sky-400 hover:shadow-md";
            let barCls = "bg-sky-400 border-sky-500";
            let badge: string | null = null;
            if (isDone && isAnswer) {
              colCls = "bg-emerald-50 border-emerald-500 ring-4 ring-emerald-200 shadow-md";
              barCls = "bg-emerald-400 border-emerald-600";
              badge = "✓";
            } else if (isWrongTried) {
              colCls = "bg-rose-50 border-rose-500 ring-4 ring-rose-200 opacity-85";
              barCls = "bg-rose-400 border-rose-600";
              badge = "✕";
            } else if (isDone) {
              colCls = "bg-white/50 border-slate-200 opacity-60";
            }

            return (
              <button
                key={s.label}
                type="button"
                disabled={isDone || isWrongTried}
                onClick={() => onAnswer(val)}
                className={`relative flex flex-col items-center justify-end gap-1 p-2.5 pt-6 rounded-2xl border-2 transition-all active:scale-95 min-h-[188px] ${colCls}`}
              >
                {badge && (
                  <span
                    className={`absolute top-1.5 right-2 text-base font-black ${
                      badge === "✓" ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {badge}
                  </span>
                )}
                <span className="text-sm font-extrabold text-sky-700">{s.count}</span>
                <div className="flex flex-col-reverse gap-1.5">
                  {Array.from({ length: s.count }).map((_, i) => (
                    <div key={i} className={`w-12 sm:w-16 h-5 rounded-md border transition-colors ${barCls}`} />
                  ))}
                </div>
                <div className="mt-1.5 flex items-center gap-1 text-sm sm:text-base font-extrabold text-slate-800">
                  <span>{s.emoji}</span>
                  <span>{s.label}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 4. 注意力训练（找目标 / 听音）
  if (kind === "attention_pick") {
    return (
      <div className="mb-4">
        {data.subtype === "find_target" ? (
          <div className="px-6 py-3 rounded-2xl bg-indigo-50 border-2 border-indigo-200 text-3xl font-extrabold tracking-widest text-indigo-700">
            {data.target}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2.5">
            <span
              className={`px-3.5 py-1 rounded-full text-xs sm:text-sm font-black border ${
                data.reverse
                  ? "bg-amber-50 text-amber-700 border-amber-300"
                  : "bg-sky-50 text-sky-700 border-sky-300"
              }`}
            >
              {data.reverse ? "🔁 倒着选（从后往前）" : "➡️ 按顺序选（从前往后）"}
            </span>
            <button
              type="button"
              onClick={() => void playSpeech(data.spoken_text, "zh")}
              className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-extrabold text-lg shadow active:scale-95"
            >
              <Volume2 className="w-6 h-6" />
              点击听数字串
            </button>
          </div>
        )}
      </div>
    );
  }

  // 5. 故事题 / 操作加减
  if (kind === "story_ops") {
    const sub = data.subtype;
    return (
      <div className="w-full max-w-2xl bg-amber-50/70 border-2 border-amber-200 rounded-3xl p-5 sm:p-6 mb-4 flex items-center justify-center gap-4 flex-wrap">
        {sub === "op_add" && (
          <>
            <span className="text-3xl tracking-wider">{"🍎".repeat(data.a)}</span>
            <span className="text-2xl font-extrabold text-emerald-600">+</span>
            <span className="text-3xl tracking-wider">{"🍏".repeat(data.b)}</span>
          </>
        )}
        {sub === "op_sub" && (
          <div className="flex flex-wrap gap-2 justify-center">
            {Array.from({ length: data.total }).map((_, i) => (
              <span key={i} className={`text-3xl relative ${i >= data.total - data.take ? "opacity-35 grayscale" : ""}`}>
                🍪
                {i >= data.total - data.take && <span className="absolute inset-0 flex items-center justify-center text-rose-600 font-extrabold text-2xl">✕</span>}
              </span>
            ))}
          </div>
        )}
        {sub === "story_eq" &&
          (data.op === "+" ? (
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <div className="flex flex-wrap gap-1.5 justify-center">
                {Array.from({ length: data.a }).map((_, i) => (
                  <span key={i} className="text-3xl">{data.emoji}</span>
                ))}
              </div>
              <span className="text-2xl font-extrabold text-emerald-600">+</span>
              <div className="flex flex-wrap gap-1.5 justify-center px-3 py-1.5 rounded-xl border-2 border-dashed border-emerald-400 bg-emerald-50/70">
                {Array.from({ length: data.b }).map((_, i) => (
                  <span key={i} className="text-3xl">{data.emoji}</span>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <div className="flex flex-wrap gap-1.5 justify-center">
                {Array.from({ length: Math.max(0, data.a - data.b) }).map((_, i) => (
                  <span key={i} className="text-3xl">{data.emoji}</span>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5 justify-center px-2.5 py-1 rounded-xl border-2 border-dashed border-rose-400 bg-rose-50/70">
                {Array.from({ length: data.b }).map((_, i) => (
                  <span key={i} className="text-3xl relative inline-flex items-center justify-center">
                    <span className="opacity-45 grayscale">{data.emoji}</span>
                    <span className="absolute inset-0 flex items-center justify-center text-rose-600 font-extrabold text-2xl">✕</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
      </div>
    );
  }

  // 6. 周期 / 类比推理（支持点击飞入 ? 框）
  if (kind === "sequence_logic") {
    if (data.subtype === "period") {
      const seq = (data.sequence as string[]) || [];
      const opts = (question.options || []) as string[];
      const isRetryMode = wrongAttempts !== undefined;
      const isDone = isRetryMode ? feedback === "correct" : feedback !== null;
      const isPeriodFilled = !periodFly && (periodSolved || feedback === "correct");

      const handlePickPeriod = (opt: string, e: React.MouseEvent<HTMLButtonElement>) => {
        if (isDone || periodFly) return;
        const isAns = String(opt) === String(question.answer);
        if (isAns && periodSlotRef.current) {
          const srcRect = e.currentTarget.getBoundingClientRect();
          const dstRect = periodSlotRef.current.getBoundingClientRect();
          const fromX = srcRect.left + srcRect.width / 2;
          const fromY = srcRect.top + srcRect.height / 2;
          const toX = dstRect.left + dstRect.width / 2;
          const toY = dstRect.top + dstRect.height / 2;
          setPeriodFly({ symbol: opt, x: fromX, y: fromY, landed: false });
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              setPeriodFly((prev) => (prev ? { ...prev, x: toX, y: toY, landed: true } : null));
            });
          });
          window.setTimeout(() => {
            setPeriodSolved(true);
            setPeriodFly(null);
          }, 650);
        }
        onAnswer(opt);
      };

      return (
        <div className="w-full max-w-2xl flex flex-col items-center gap-5 relative">
          {periodFly && (
            <div
              className="fixed z-50 pointer-events-none transition-all duration-[650ms] ease-in-out"
              style={{
                left: periodFly.x,
                top: periodFly.y,
                transform: `translate(-50%, -50%) scale(${periodFly.landed ? 1.2 : 1})`,
              }}
            >
              <span className="text-4xl">{periodFly.symbol}</span>
            </div>
          )}

          <div className="w-full flex items-center justify-center gap-2 sm:gap-3 bg-purple-50 border-2 border-purple-200 rounded-3xl px-4 py-5 flex-wrap">
            {seq.map((item, idx) => {
              const isBlank = item === "?";
              return (
                <div
                  key={idx}
                  ref={isBlank ? periodSlotRef : undefined}
                  className={`w-13 h-13 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center text-3xl sm:text-4xl font-extrabold transition-all ${
                    isBlank
                      ? isPeriodFilled
                        ? "bg-emerald-50 border-2 border-emerald-500 ring-4 ring-emerald-200 scale-110"
                        : "bg-white border-2 border-dashed border-purple-400 text-purple-600"
                      : "bg-white shadow-sm"
                  }`}
                >
                  {isBlank ? (isPeriodFilled ? String(question.answer) : "?") : item}
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 w-full max-w-xl">
            {opts.map((opt) => {
              const isAns = String(opt) === String(question.answer);
              const isSelected = selectedOption !== null && selectedOption !== undefined && String(selectedOption) === String(opt);
              const isWrongTried = isRetryMode
                ? wrongAttempts.some((w) => String(w) === String(opt))
                : feedback !== null && isSelected && !isAns;
              let cls = "bg-sky-500 hover:bg-sky-600 text-white shadow-md";
              let badge: string | null = null;
              if (isDone && isAns) {
                cls = "bg-emerald-500 text-white ring-4 ring-emerald-200";
                badge = "✓";
              } else if (isWrongTried) {
                cls = "bg-rose-500 text-white ring-4 ring-rose-200 opacity-85";
                badge = "✕";
              } else if (isDone) {
                cls = "bg-slate-200 text-slate-400 opacity-45";
              }
              return (
                <button
                  key={String(opt)}
                  type="button"
                  disabled={isDone || isWrongTried || Boolean(periodFly)}
                  onClick={(e) => handlePickPeriod(String(opt), e)}
                  className={`relative py-4 px-4 rounded-2xl text-3xl sm:text-4xl font-extrabold flex items-center justify-center gap-2 active:scale-95 transition-all ${cls}`}
                >
                  <span>{opt}</span>
                  {badge && <span className="text-xl font-black">{badge}</span>}
                </button>
              );
            })}
          </div>
        </div>
      );
    }
    return null;
  }

  // 7. 空间方位 3x3 九宫格（支持直接点击图上格位作答）
  if (kind === "spatial_grid") {
    const center = data.center as [string, string];
    const nbMap = Object.fromEntries(
      (data.neighbors as [string, string, string][]).map((x) => [x[0], { emoji: x[1], name: x[2] }])
    );
    const isRetryMode = wrongAttempts !== undefined;
    const isDone = isRetryMode ? feedback === "correct" : feedback !== null;

    const cell = (key: string) => {
      const info = nbMap[key];
      if (!info) return <div className="h-16 sm:h-20 rounded-2xl bg-sky-100/50" />;
      const val = `${info.emoji} ${info.name}`;
      const isAns = val === String(question.answer);
      const isWrongTried = isRetryMode
        ? wrongAttempts.some((w) => String(w) === val)
        : feedback !== null && selectedOption === val && !isAns;

      let cls = "bg-white hover:bg-sky-50 border-sky-200 hover:border-sky-400 shadow-sm";
      let badge: string | null = null;
      if (isDone && isAns) {
        cls = "bg-emerald-100 border-emerald-500 ring-4 ring-emerald-200";
        badge = "✓";
      } else if (isWrongTried) {
        cls = "bg-rose-100 border-rose-400 opacity-75";
        badge = "✕";
      } else if (isDone) {
        cls = "bg-slate-50 border-slate-200 opacity-50";
      }

      return (
        <button
          type="button"
          disabled={isDone || isWrongTried}
          onClick={() => onAnswer(val)}
          className={`relative h-16 sm:h-20 rounded-2xl border-2 flex flex-col items-center justify-center active:scale-95 transition-all ${cls}`}
        >
          {badge && (
            <span
              className={`absolute top-0.5 right-1.5 text-xs font-black ${
                badge === "✓" ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              {badge}
            </span>
          )}
          <span className="text-2xl sm:text-3xl leading-none">{info.emoji}</span>
          <span className="text-[10px] font-bold text-slate-500 mt-1">{info.name}</span>
        </button>
      );
    };

    return (
      <div className="flex flex-col items-center mb-2">
        <p className="text-xs font-bold text-sky-700 mb-2">👆 直接点击九宫格中对应位置的动物/物品</p>
        <div className="grid grid-cols-3 gap-2.5 w-64 sm:w-72 bg-sky-50 p-3.5 rounded-3xl border-2 border-sky-200">
          {cell("左上")}
          {cell("上面")}
          {cell("右上")}
          {cell("左边")}
          <div className="h-16 sm:h-20 rounded-2xl bg-amber-100 border-2 border-amber-300 flex flex-col items-center justify-center shadow-sm">
            <span className="text-2xl sm:text-3xl leading-none">{center[0]}</span>
            <span className="text-[10px] font-extrabold text-amber-800 mt-1">中心</span>
          </div>
          {cell("右边")}
          {cell("左下")}
          {cell("下面")}
          {cell("右下")}
        </div>
      </div>
    );
  }

  // 8. 图形运动 / 柱体切面 SVG 演示
  if (kind === "svg_motion") {
    const mot = data.motion;
    if (mot === "prism_slice") {
      return (
        <div className="bg-sky-50 rounded-2xl p-4 border-2 border-sky-200 mb-4 flex items-center gap-4">
          <ThinkingSvgShape shape={data.prism_shape} color="#38bdf8" size={90} />
          <span className="text-sm font-bold text-slate-600">{(data.action_label as string) || "横着切一刀 ✂️"}</span>
        </div>
      );
    }
    const shapeId = (data.shape as string) || "flag_asym";
    const transformRight =
      mot === "平移"
        ? (data.trans_cls as string) || "translate-x-2"
        : mot === "旋转"
          ? (data.rot_cls as string) || "rotate-90"
          : (data.flip_cls as string) || "-scale-x-100";
    return (
      <div className="bg-indigo-50 rounded-2xl p-4 border-2 border-indigo-200 mb-4 flex items-center gap-5">
        <div className="w-16 h-16 bg-white rounded-xl flex items-center justify-center">
          <ThinkingSvgShape shape={shapeId} color="#6366f1" size={56} />
        </div>
        <span className="text-2xl font-extrabold text-indigo-500">→</span>
        <div className={`w-16 h-16 bg-white rounded-xl flex items-center justify-center ${transformRight}`}>
          <ThinkingSvgShape shape={shapeId} color="#6366f1" size={56} />
        </div>
      </div>
    );
  }

  // 9. 迷宫游戏（可点击交互）
  if (kind === "maze_grid") {
    const size = data.size as number;
    const walls = new Set((data.walls as [number, number][]).map(([r, c]) => `${r},${c}`));
    const goal = data.goal as [number, number];
    const start = data.start as [number, number];
    const startEmoji = (data.start_emoji as string) || "🐭";
    const goalEmoji = (data.goal_emoji as string) || "🧀";
    const cellSize =
      size >= 7 ? "w-10 h-10 text-lg" : size === 6 ? "w-11 h-11 text-xl" : size === 5 ? "w-12 h-12 text-xl" : "w-14 h-14 text-2xl";

    const handleStep = (r: number, c: number) => {
      if (feedback !== null || walls.has(`${r},${c}`)) return;
      const dr = r - mazePos[0];
      const dc = c - mazePos[1];
      if (dr !== 0 && dc !== 0) return;
      if (dr === 0 && dc === 0) return;

      const stepR = dr === 0 ? 0 : dr > 0 ? 1 : -1;
      const stepC = dc === 0 ? 0 : dc > 0 ? 1 : -1;
      const steps = Math.max(Math.abs(dr), Math.abs(dc));
      const pathKeys: string[] = [];
      let reachedGoal = false;
      let curR = mazePos[0];
      let curC = mazePos[1];

      for (let i = 0; i < steps; i++) {
        curR += stepR;
        curC += stepC;
        const k = `${curR},${curC}`;
        if (walls.has(k)) return;
        pathKeys.push(k);
        if (curR === goal[0] && curC === goal[1]) {
          reachedGoal = true;
          break;
        }
      }

      setMazePos([curR, curC]);
      setMazeTrail((t) => [...t, ...pathKeys.filter((k) => !t.includes(k))]);
      if (reachedGoal) {
        onAnswer("GOAL");
      }
    };

    return (
      <div className="flex flex-col items-center gap-2 mb-2">
        <div className="grid gap-1 bg-amber-50 p-2.5 sm:p-3 rounded-2xl border-2 border-amber-200" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
          {Array.from({ length: size * size }).map((_, idx) => {
            const r = Math.floor(idx / size);
            const c = idx % size;
            const key = `${r},${c}`;
            const isWall = walls.has(key);
            const isHere = mazePos[0] === r && mazePos[1] === c;
            const isGoal = goal[0] === r && goal[1] === c;
            const visited = mazeTrail.includes(key);
            return (
              <button
                key={key}
                type="button"
                disabled={feedback !== null || isWall}
                onClick={() => handleStep(r, c)}
                className={`${cellSize} rounded-xl flex items-center justify-center font-bold transition-all ${
                  isWall
                    ? "bg-slate-400 cursor-not-allowed"
                    : isHere
                      ? "bg-sky-500 text-white scale-105 shadow"
                      : isGoal
                        ? "bg-amber-200 border-2 border-amber-400"
                        : visited
                          ? "bg-emerald-100"
                          : "bg-white hover:bg-sky-100 border border-slate-200"
                }`}
              >
                {isWall ? "🧱" : isHere ? startEmoji : isGoal ? goalEmoji : ""}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-500">
          <span>💡 支持直线无墙滑步或方向键 ↑↓←→</span>
          <button
            type="button"
            onClick={() => {
              setMazePos(start);
              setMazeTrail([`${start[0]},${start[1]}`]);
            }}
            className="font-bold flex items-center gap-1 hover:text-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" /> 重新开始
          </button>
        </div>
      </div>
    );
  }

  // 10. 舒尔特方格
  if (kind === "schulte_grid") {
    const nums = data.numbers as number[];
    const gridSize = data.size as number;
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="flex items-center gap-4 text-sm font-extrabold text-slate-600">
          <span>下一个要找：<span className="text-xl text-sky-600">{nextSchulte}</span></span>
          <span>用时：{elapsedSec} 秒</span>
        </div>
        <div className="grid gap-2 bg-sky-50 p-3 rounded-2xl border-2 border-sky-200" style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}>
          {nums.map((n) => {
            const done = n < nextSchulte;
            return (
              <button
                key={n}
                type="button"
                disabled={feedback !== null || done}
                onClick={() => {
                  if (n === nextSchulte) {
                    if (n === gridSize * gridSize) {
                      setNextSchulte(n + 1);
                      onAnswer(n);
                    } else {
                      setNextSchulte(n + 1);
                    }
                  }
                }}
                className={`w-16 h-16 rounded-2xl text-2xl font-extrabold transition-all active:scale-95 ${
                  done
                    ? "bg-emerald-500 text-white"
                    : "bg-white hover:bg-sky-100 text-slate-800 border-2 border-sky-200 shadow-sm"
                }`}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 11. 4x4 简单数独
  if (kind === "mini_sudoku") {
    const solution = data.solution as number[][];
    const origPuzzle = data.puzzle as (number | null)[][];

    const fillNumber = (num: number) => {
      if (!activeCell || feedback !== null) return;
      const [r, c] = activeCell;
      const next = sudokuBoard.map((row) => [...row]);
      next[r][c] = num;
      setSudokuBoard(next);

      const allFilled = next.every((row) => row.every((v) => v !== null));
      if (allFilled) {
        const solved = next.every((row, ri) => row.every((v, ci) => v === solution[ri][ci]));
        onAnswer(solved ? "SOLVED" : "WRONG");
      }
    };

    return (
      <div className="flex flex-col items-center gap-3">
        <div className="grid grid-cols-4 gap-1.5 bg-indigo-50 p-3 rounded-2xl border-2 border-indigo-200">
          {sudokuBoard.map((row, r) =>
            row.map((val, c) => {
              const isFixed = origPuzzle[r]?.[c] !== null;
              const isSel = activeCell?.[0] === r && activeCell?.[1] === c;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  disabled={feedback !== null || isFixed}
                  onClick={() => setActiveCell([r, c])}
                  className={`w-12 h-12 rounded-xl text-xl font-extrabold flex items-center justify-center transition-all ${
                    isFixed
                      ? "bg-indigo-100 text-indigo-900"
                      : isSel
                        ? "bg-amber-200 border-2 border-amber-500 text-slate-900"
                        : "bg-white border-2 border-dashed border-indigo-300 text-sky-600"
                  }`}
                >
                  {val ?? "?"}
                </button>
              );
            })
          )}
        </div>
        <div className="flex gap-2">
          {[1, 2, 3, 4].map((num) => (
            <button
              key={num}
              type="button"
              disabled={feedback !== null || !activeCell}
              onClick={() => fillNumber(num)}
              className="w-12 h-11 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-40 text-white font-extrabold text-xl active:scale-95"
            >
              {num}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (
    kind === "triple_compare" ||
    kind === "inequality_extremum" ||
    kind === "paper_cut_unfold" ||
    kind === "cycle_fill_mid" ||
    kind === "grid_cipher" ||
    kind === "grid_missing_num" ||
    kind === "grid_row_col_flower" ||
    kind === "grid_coord_locate"
  ) {
    return (
      <ThinkingMobiGames
        question={question}
        feedback={feedback}
        selectedOption={selectedOption}
        wrongAttempts={wrongAttempts}
        onAnswer={onAnswer}
      />
    );
  }

  return null;
}
