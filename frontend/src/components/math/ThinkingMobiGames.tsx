import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { MathQuestion } from "../../types";
import { FlyToSlotOverlay, useFlyToSlot } from "./FlyToSlotOverlay";
import { PaperCutPreview, ThinkingSvgShape } from "./ThinkingSvgShapes";

interface Props {
  question: MathQuestion;
  feedback: "correct" | "wrong" | null;
  selectedOption?: number | string | null;
  wrongAttempts?: (number | string)[];
  onAnswer: (chosen: number | string) => void;
}

export function ThinkingMobiGames({ question, feedback, selectedOption, wrongAttempts, onAnswer }: Props) {
  const kind = question.thinking_kind;
  const data = (question.thinking_data || {}) as Record<string, any>;
  const isRetryMode = wrongAttempts !== undefined;
  const isDone = isRetryMode ? feedback === "correct" : feedback !== null;

  // triple_compare
  const [tripleSyms, setTripleSyms] = useState<[string | null, string | null]>([null, null]);
  const [tripleSlot, setTripleSlot] = useState<0 | 1>(0);
  const tripleSlotRefs = useRef<[HTMLButtonElement | null, HTMLButtonElement | null]>([null, null]);
  const {
    flyState: tripleFlyState,
    triggerFly: triggerTripleFly,
    resetFly: resetTripleFly,
  } = useFlyToSlot<string>();

  // cycle_fill_mid
  const [flowerColors, setFlowerColors] = useState<Record<number, { id: string; color: string }>>({});
  const [activeFlowerIdx, setActiveFlowerIdx] = useState<number | null>(null);
  const [wrongFlowerIds, setWrongFlowerIds] = useState<string[]>([]);
  const [flowerFly, setFlowerFly] = useState<{
    color: string;
    x: number;
    y: number;
    landed: boolean;
  } | null>(null);
  const [flowerSolved, setFlowerSolved] = useState(false);

  // grid_cipher
  const [cipherGrid, setCipherGrid] = useState<number[][]>(() =>
    Array.from({ length: 3 }, () => [0, 0, 0])
  );

  // grid_missing_num
  const [missGrid, setMissGrid] = useState<(number | null)[][]>(() =>
    Array.isArray(data.puzzle) ? data.puzzle.map((r: (number | null)[]) => [...r]) : []
  );
  const [activeMissCell, setActiveMissCell] = useState<[number, number] | null>(null);

  // grid_row_col_flower
  const [flowerGrid, setFlowerGrid] = useState<(string | null)[][]>(() =>
    Array.isArray(data.puzzle) ? data.puzzle.map((r: (string | null)[]) => [...r]) : []
  );

  // grid_coord_locate
  const [coordPicks, setCoordPicks] = useState<[number, number][]>([]);

  useEffect(() => {
    setTripleSyms([null, null]);
    setTripleSlot(0);
    resetTripleFly();
    setFlowerColors({});
    const missing = (data.missing as number[]) || [];
    setActiveFlowerIdx(missing[0] ?? null);
    setWrongFlowerIds([]);
    setFlowerFly(null);
    setFlowerSolved(false);
    setCipherGrid(Array.from({ length: 3 }, () => [0, 0, 0]));
    if (Array.isArray(data.puzzle)) {
      setMissGrid(data.puzzle.map((r: (number | null)[]) => [...r]));
      setFlowerGrid(data.puzzle.map((r: (string | null)[]) => [...r]));
      const holes: [number, number][] = [];
      (data.puzzle as unknown[][]).forEach((row, ri) =>
        row.forEach((v, ci) => {
          if (v === null) holes.push([ri, ci]);
        })
      );
      setActiveMissCell(holes[0] ?? null);
    }
    setCoordPicks([]);
  }, [question.item_key]);

  // 1. 三数连比
  if (kind === "triple_compare") {
    const [a, b, c] = (data.nums as number[]) || [1, 3, 5];
    const pickSym = (sym: string, sourceEl: HTMLElement | null) => {
      if (isDone || tripleFlyState) return;
      const targetSlot = tripleSlot;
      triggerTripleFly(sym, sourceEl, tripleSlotRefs.current[targetSlot], 450, () => {
        const next: [string | null, string | null] = [...tripleSyms];
        next[targetSlot] = sym;
        setTripleSyms(next);
        if (next[0] && next[1]) {
          onAnswer(`${next[0]},${next[1]}`);
        } else {
          setTripleSlot(targetSlot === 0 ? 1 : 0);
        }
      });
    };
    return (
      <div className="w-full max-w-2xl flex flex-col items-center gap-8 sm:gap-10">
        <FlyToSlotOverlay flyState={tripleFlyState} durationMs={450} landedScale={1.08}>
          {(sym) => (
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-sky-500 text-white border-2 border-white shadow-2xl flex items-center justify-center text-3xl sm:text-4xl font-black">
              {sym}
            </div>
          )}
        </FlyToSlotOverlay>
        <div className="w-full bg-sky-50 border-2 border-sky-200 rounded-3xl py-7 px-5 flex items-center justify-center gap-3 sm:gap-5 text-4xl sm:text-5xl font-black text-slate-800 shadow-xs">
          <span>{a}</span>
          <button
            ref={(el) => {
              tripleSlotRefs.current[0] = el;
            }}
            type="button"
            disabled={isDone || Boolean(tripleFlyState)}
            onClick={() => setTripleSlot(0)}
            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 flex items-center justify-center transition-all ${
              tripleSlot === 0 && !isDone
                ? "bg-amber-100 border-amber-500 ring-4 ring-amber-200 text-amber-700"
                : tripleSyms[0]
                  ? "bg-sky-100 border-sky-400 text-sky-700"
                  : "bg-white border-sky-300 text-sky-600"
            }`}
          >
            {tripleSyms[0] || "?"}
          </button>
          <span>{b}</span>
          <button
            ref={(el) => {
              tripleSlotRefs.current[1] = el;
            }}
            type="button"
            disabled={isDone || Boolean(tripleFlyState)}
            onClick={() => setTripleSlot(1)}
            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 flex items-center justify-center transition-all ${
              tripleSlot === 1 && !isDone
                ? "bg-amber-100 border-amber-500 ring-4 ring-amber-200 text-amber-700"
                : tripleSyms[1]
                  ? "bg-sky-100 border-sky-400 text-sky-700"
                  : "bg-white border-sky-300 text-sky-600"
            }`}
          >
            {tripleSyms[1] || "?"}
          </button>
          <span>{c}</span>
        </div>
        <div className="flex flex-col items-center gap-3 w-full">
          <div className="grid grid-cols-2 gap-4 sm:gap-5 w-full max-w-sm">
            {[">", "<"].map((sym) => (
              <button
                key={sym}
                type="button"
                disabled={isDone || Boolean(tripleFlyState)}
                onClick={(e) => pickSym(sym, e.currentTarget)}
                className="h-16 sm:h-20 rounded-2xl border-b-4 border-sky-700 bg-sky-500 hover:bg-sky-600 text-white text-3xl sm:text-4xl font-black shadow-md active:scale-95 transition-all disabled:opacity-50"
              >
                {sym}
              </button>
            ))}
          </div>
          {(tripleSyms[0] || tripleSyms[1]) && !isDone && (
            <button
              type="button"
              disabled={Boolean(tripleFlyState)}
              onClick={() => {
                setTripleSyms([null, null]);
                setTripleSlot(0);
              }}
              className="text-xs font-bold text-slate-500 hover:text-slate-700 flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> 重新选择
            </button>
          )}
        </div>
      </div>
    );
  }

  // 2. 不等式极值（盘子最少/最多放几个）
  if (kind === "inequality_extremum") {
    const em = (data.emoji as string) || "🍉";
    const leftCount = (data.left_count as number) || 4;
    const sym = (data.symbol as string) || "<";
    return (
      <div className="w-full max-w-2xl bg-emerald-50/70 border-2 border-emerald-200 rounded-3xl p-5 sm:p-6 mb-4 flex items-center justify-center gap-5 sm:gap-8">
        <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-full bg-white border-4 border-emerald-200 shadow-inner p-3 flex flex-wrap items-center justify-center gap-1">
          {Array.from({ length: leftCount }).map((_, i) => (
            <span key={i} className="text-2xl sm:text-3xl leading-none">{em}</span>
          ))}
        </div>
        <div className="text-5xl font-black text-emerald-700">{sym}</div>
        <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-full bg-white border-4 border-dashed border-amber-400 shadow-inner flex flex-col items-center justify-center">
          <span className="text-3xl font-black text-amber-500">?</span>
          <span className="text-xs font-bold text-slate-500 mt-1">
            {data.ask === "min" ? "最少放几个" : "最多放几个"}
          </span>
        </div>
      </div>
    );
  }

  // 3. 对折剪纸展开预测
  if (kind === "paper_cut_unfold") {
    const cards = (data.cards as { id: string; shape: string; color: string }[]) || [];
    return (
      <div className="w-full flex flex-col items-center gap-3">
        <PaperCutPreview shape={data.cut_shape as string} />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-xl">
          {cards.map((item) => {
            const isAnswer = String(item.id) === String(question.answer);
            const isSelected = selectedOption !== null && selectedOption !== undefined && String(item.id) === String(selectedOption);
            const isWrongTried = isRetryMode
              ? wrongAttempts.some((w) => String(w) === String(item.id))
              : feedback !== null && isSelected && !isAnswer;
            let cls = "bg-sky-50 hover:bg-sky-100 border-sky-200";
            let badge: string | null = null;
            if (isDone && isAnswer) {
              cls = "bg-emerald-50 border-emerald-500 ring-4 ring-emerald-200";
              badge = "✓";
            } else if (isWrongTried) {
              cls = "bg-rose-50 border-rose-500 ring-4 ring-rose-200 opacity-85";
              badge = "✕";
            } else if (isDone) {
              cls = "bg-slate-50 border-slate-200 opacity-60";
            }
            return (
              <button
                key={item.id}
                type="button"
                disabled={isDone || isWrongTried}
                onClick={() => onAnswer(item.id)}
                className={`relative p-3 rounded-2xl border-2 flex items-center justify-center min-h-[104px] active:scale-95 transition-all ${cls}`}
              >
                {badge && (
                  <span className={`absolute top-1.5 right-2 text-lg font-black ${badge === "✓" ? "text-emerald-600" : "text-rose-600"}`}>
                    {badge}
                  </span>
                )}
                <ThinkingSvgShape shape={item.shape} color={item.color} size={68} />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 4. 周期中间缺项涂色（单排展示 + 点击飞入 + 即时纠错）
  if (kind === "cycle_fill_mid") {
    const seq = (data.sequence as { id: string; label: string; color: string }[]) || [];
    const missing = (data.missing as number[]) || [];
    const palette = (data.palette as { id: string; label: string; color: string }[]) || [];

    const FlowerSvg = ({ fill, cls = "w-11 h-13 sm:w-14 sm:h-16" }: { fill: string; cls?: string }) => (
      <svg viewBox="0 0 40 46" className={cls}>
        <line x1="20" y1="24" x2="20" y2="44" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" />
        <circle cx="20" cy="11" r="6" fill={fill} stroke="#475569" strokeWidth="1.5" />
        <circle cx="12" cy="17" r="6" fill={fill} stroke="#475569" strokeWidth="1.5" />
        <circle cx="28" cy="17" r="6" fill={fill} stroke="#475569" strokeWidth="1.5" />
        <circle cx="15" cy="25" r="6" fill={fill} stroke="#475569" strokeWidth="1.5" />
        <circle cx="25" cy="25" r="6" fill={fill} stroke="#475569" strokeWidth="1.5" />
        <circle cx="20" cy="19" r="5" fill="#fde047" stroke="#ca8a04" strokeWidth="1.2" />
      </svg>
    );

    const handlePaint = (cItem: { id: string; color: string }, e: React.MouseEvent<HTMLButtonElement>) => {
      if (isDone || flowerFly || activeFlowerIdx === null) return;
      const expected = seq[activeFlowerIdx];
      if (!expected || cItem.id !== expected.id) {
        setWrongFlowerIds((prev) => (prev.includes(cItem.id) ? prev : [...prev, cItem.id]));
        onAnswer("WRONG");
        return;
      }

      const targetBtn = document.getElementById(`cycle-flower-slot-${activeFlowerIdx}`);
      const srcRect = e.currentTarget.getBoundingClientRect();
      const fromX = srcRect.left + srcRect.width / 2;
      const fromY = srcRect.top + srcRect.height / 2;
      const slotIdx = activeFlowerIdx;

      setWrongFlowerIds([]);
      if (targetBtn) {
        const dstRect = targetBtn.getBoundingClientRect();
        const toX = dstRect.left + dstRect.width / 2;
        const toY = dstRect.top + dstRect.height / 2;
        setFlowerFly({ color: cItem.color, x: fromX, y: fromY, landed: false });
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setFlowerFly((prev) => (prev ? { ...prev, x: toX, y: toY, landed: true } : null));
          });
        });
        window.setTimeout(() => {
          const next = { ...flowerColors, [slotIdx]: cItem };
          setFlowerColors(next);
          setFlowerFly(null);
          const nextUnfilled = missing.find((m) => !next[m]);
          setActiveFlowerIdx(nextUnfilled ?? null);
          if (missing.every((m) => Boolean(next[m]))) {
            setFlowerSolved(true);
            onAnswer("SOLVED");
          }
        }, 650);
      } else {
        const next = { ...flowerColors, [slotIdx]: cItem };
        setFlowerColors(next);
        const nextUnfilled = missing.find((m) => !next[m]);
        setActiveFlowerIdx(nextUnfilled ?? null);
        if (missing.every((m) => Boolean(next[m]))) {
          setFlowerSolved(true);
          onAnswer("SOLVED");
        }
      }
    };

    const showCompleted = flowerSolved || isDone;

    return (
      <div className="w-full max-w-4xl flex flex-col items-center gap-5 relative">
        {flowerFly && (
          <div
            className="fixed z-50 pointer-events-none transition-all duration-[650ms] ease-in-out"
            style={{
              left: flowerFly.x,
              top: flowerFly.y,
              transform: `translate(-50%, -50%) scale(${flowerFly.landed ? 1.1 : 1})`,
            }}
          >
            <FlowerSvg fill={flowerFly.color} cls="w-14 h-16" />
          </div>
        )}

        <div
          className="relative w-full bg-emerald-50/80 border-2 border-emerald-200 rounded-3xl px-2.5 py-5 sm:px-5 sm:py-6 grid gap-1 sm:gap-2 items-center justify-items-center"
          style={{ gridTemplateColumns: `repeat(${Math.max(seq.length, 1)}, minmax(0, 1fr))` }}
        >
          {showCompleted && (
            <span className="absolute -top-3 right-3 px-3.5 py-1 rounded-full bg-emerald-500 text-white text-xs sm:text-sm font-black shadow whitespace-nowrap">
              ✨ 规律对啦！
            </span>
          )}
          {seq.map((item, idx) => {
            const isMiss = missing.includes(idx);
            const painted = flowerColors[idx];
            const fill = isMiss ? (painted ? painted.color : "#ffffff") : item.color;
            const isActive = activeFlowerIdx === idx && !flowerFly;
            return (
              <button
                key={idx}
                id={`cycle-flower-slot-${idx}`}
                type="button"
                disabled={!isMiss || isDone || Boolean(flowerFly)}
                onClick={() => {
                  if (isMiss && !painted) {
                    setActiveFlowerIdx(idx);
                    setWrongFlowerIds([]);
                  }
                }}
                className={`p-1 sm:p-1.5 rounded-2xl transition-all flex items-center justify-center ${
                  isMiss && !painted
                    ? isActive
                      ? "bg-amber-100 ring-4 ring-amber-300 scale-110"
                      : "bg-white/95 border-2 border-dashed border-amber-400 hover:scale-105"
                    : isMiss && painted
                      ? "bg-emerald-100/80 ring-2 ring-emerald-400 scale-105"
                      : "cursor-default"
                }`}
              >
                <FlowerSvg fill={fill} cls="w-8 h-10 sm:w-12 sm:h-14 md:w-14 md:h-16" />
              </button>
            );
          })}
        </div>

        <div
          className={
            palette.length <= 2
              ? "grid grid-cols-2 gap-4 w-full max-w-md"
              : "grid grid-cols-3 gap-3 sm:gap-4 w-full max-w-xl"
          }
        >
          {palette.map((c) => {
            const isWrong = wrongFlowerIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                disabled={isDone || Boolean(flowerFly) || activeFlowerIdx === null || isWrong}
                onClick={(e) => handlePaint(c, e)}
                className={`relative py-3 px-4 rounded-2xl border-2 shadow-sm font-extrabold text-sm sm:text-base flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
                  isWrong
                    ? "bg-rose-50 border-rose-400 text-rose-600 ring-4 ring-rose-100 opacity-80"
                    : "bg-white border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50/40 text-slate-700"
                }`}
              >
                {isWrong && (
                  <span className="absolute top-1.5 right-2.5 text-base font-black text-rose-600">✕</span>
                )}
                <FlowerSvg fill={c.color} cls="w-12 h-14 sm:w-14 sm:h-16" />
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 5. 图形密码代换方格
  if (kind === "grid_cipher") {
    const legend = (data.legend as { emoji: string; value: number; text: string }[]) || [];
    const template = (data.template as (string | null)[][]) || [];
    const solution = (data.solution as number[][]) || [];
    const token = (data.token as string) || "🟢";

    const tapCell = (r: number, c: number) => {
      if (isDone) return;
      const next = cipherGrid.map((row) => [...row]);
      next[r][c] = (next[r][c] + 1) % 6;
      setCipherGrid(next);
    };

    const submitCipher = () => {
      const ok = cipherGrid.every((row, ri) => row.every((v, ci) => v === solution[ri][ci]));
      onAnswer(ok ? "SOLVED" : "WRONG");
    };

    return (
      <div className="w-full max-w-2xl flex flex-col items-center gap-4">
        <div className="flex flex-wrap justify-center gap-2">
          {legend.map((lg, idx) => (
            <span key={idx} className="px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-sm font-extrabold text-slate-700">
              {lg.text}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-4 sm:gap-6 items-center">
          <div className="flex flex-col items-center">
            <span className="text-xs font-bold text-slate-500 mb-1.5">图形位置</span>
            <div className="grid grid-cols-3 gap-1.5 bg-indigo-50 p-2.5 rounded-2xl border-2 border-indigo-200">
              {template.map((row, r) =>
                row.map((val, c) => (
                  <div
                    key={`${r}-${c}`}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-white border border-indigo-100 flex items-center justify-center text-3xl"
                  >
                    {val || ""}
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-xs font-bold text-emerald-700 mb-1.5">点击格子放 {token}（再点可加减）</span>
            <div className="grid grid-cols-3 gap-1.5 bg-emerald-50 p-2.5 rounded-2xl border-2 border-emerald-200">
              {cipherGrid.map((row, r) =>
                row.map((cnt, c) => (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    disabled={isDone}
                    onClick={() => tapCell(r, c)}
                    className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl border-2 flex flex-wrap items-center justify-center gap-0.5 p-1 transition-all active:scale-95 ${
                      cnt > 0 ? "bg-white border-emerald-400 shadow-xs" : "bg-white/80 border-dashed border-emerald-300"
                    }`}
                  >
                    {Array.from({ length: cnt }).map((_, i) => (
                      <span key={i} className="text-xs sm:text-sm leading-none">{token}</span>
                    ))}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
        <button
          type="button"
          disabled={isDone}
          onClick={submitCipher}
          className="px-7 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-base shadow active:scale-95 disabled:opacity-50"
        >
          放好啦，检查一下 ✓
        </button>
      </div>
    );
  }

  // 6. 九宫格缺数排序
  if (kind === "grid_missing_num") {
    const orig = (data.puzzle as (number | null)[][]) || [];
    const solution = (data.solution as number[][]) || [];
    const candidates = (data.candidates as number[]) || [];

    const pickCand = (num: number) => {
      if (isDone || !activeMissCell) return;
      const [r, c] = activeMissCell;
      const next = missGrid.map((row) => [...row]);
      next[r][c] = num;
      setMissGrid(next);

      let nextCell: [number, number] | null = null;
      next.forEach((row, ri) =>
        row.forEach((v, ci) => {
          if (v === null && !nextCell) nextCell = [ri, ci];
        })
      );
      setActiveMissCell(nextCell);
      if (next.every((row) => row.every((v) => v !== null))) {
        const solved = next.every((row, ri) => row.every((v, ci) => v === solution[ri][ci]));
        onAnswer(solved ? "SOLVED" : "WRONG");
      }
    };

    return (
      <div className="flex flex-col items-center gap-3">
        <div className="grid grid-cols-3 gap-2 bg-sky-50 p-3 rounded-2xl border-2 border-sky-200">
          {missGrid.map((row, r) =>
            row.map((val, c) => {
              const isHole = orig[r]?.[c] === null;
              const isSel = activeMissCell?.[0] === r && activeMissCell?.[1] === c;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  disabled={!isHole || isDone}
                  onClick={() => isHole && setActiveMissCell([r, c])}
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl text-2xl sm:text-3xl font-black flex items-center justify-center transition-all ${
                    !isHole
                      ? "bg-white text-slate-700 border border-sky-100"
                      : isSel
                        ? "bg-amber-100 border-2 border-amber-500 ring-4 ring-amber-200 text-amber-700"
                        : "bg-sky-100/70 border-2 border-dashed border-sky-400 text-sky-700"
                  }`}
                >
                  {val ?? "?"}
                </button>
              );
            })
          )}
        </div>
        <div className="flex gap-3">
          {candidates.map((num) => (
            <button
              key={num}
              type="button"
              disabled={isDone || !activeMissCell}
              onClick={() => pickCand(num)}
              className="px-6 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-black text-xl shadow active:scale-95 disabled:opacity-45"
            >
              填入 {num}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 7. 行列唯一小花推理
  if (kind === "grid_row_col_flower") {
    const orig = (data.puzzle as (string | null)[][]) || [];
    const solution = (data.solution as string[][]) || [];

    const toggleCell = (r: number, c: number) => {
      if (isDone || orig[r]?.[c] !== null) return;
      const next = flowerGrid.map((row) => [...row]);
      const cur = next[r][c];
      next[r][c] = cur === null ? "🌸" : cur === "🌸" ? "🌿" : null;
      setFlowerGrid(next);
    };

    const submitFlower = () => {
      const allFilled = flowerGrid.every((row) => row.every((v) => v !== null));
      if (!allFilled) return;
      const ok = flowerGrid.every((row, ri) => row.every((v, ci) => v === solution[ri][ci]));
      onAnswer(ok ? "SOLVED" : "WRONG");
    };

    const allFilled = flowerGrid.length > 0 && flowerGrid.every((row) => row.every((v) => v !== null));

    return (
      <div className="flex flex-col items-center gap-3">
        <p className="text-xs font-bold text-emerald-700">👆 点击问号格切换 🌸 小花 或 🌿 小草</p>
        <div className="grid grid-cols-3 gap-2 bg-emerald-50 p-3 rounded-2xl border-2 border-emerald-200">
          {flowerGrid.map((row, r) =>
            row.map((val, c) => {
              const isFixed = orig[r]?.[c] !== null;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  disabled={isFixed || isDone}
                  onClick={() => toggleCell(r, c)}
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl text-3xl sm:text-4xl flex items-center justify-center transition-all ${
                    isFixed
                      ? "bg-white/90 border border-emerald-100"
                      : val
                        ? "bg-amber-50 border-2 border-amber-400 shadow-xs active:scale-95"
                        : "bg-white border-2 border-dashed border-emerald-400 text-emerald-400 font-black text-xl active:scale-95"
                  }`}
                >
                  {val ?? "?"}
                </button>
              );
            })
          )}
        </div>
        <button
          type="button"
          disabled={isDone || !allFilled}
          onClick={submitFlower}
          className="px-7 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-base shadow active:scale-95 disabled:opacity-45"
        >
          标好啦，检查一下 ✓
        </button>
      </div>
    );
  }

  // 8. 双向排数坐标找宝藏
  if (kind === "grid_coord_locate") {
    const targets = (data.targets as { r: number; c: number; clue: string }[]) || [];

    const clickBoard = (r: number, c: number) => {
      if (isDone) return;
      const existingIdx = coordPicks.findIndex(([pr, pc]) => pr === r && pc === c);
      if (existingIdx !== -1) {
        setCoordPicks(coordPicks.filter((_, i) => i !== existingIdx));
        return;
      }
      if (coordPicks.length >= 2) return;
      const next = [...coordPicks, [r, c] as [number, number]];
      setCoordPicks(next);
      if (next.length === 2) {
        const ok =
          next[0][0] === targets[0]?.r &&
          next[0][1] === targets[0]?.c &&
          next[1][0] === targets[1]?.r &&
          next[1][1] === targets[1]?.c;
        onAnswer(ok ? "SOLVED" : "WRONG");
      }
    };

    return (
      <div className="w-full max-w-2xl flex flex-col items-center gap-4">
        <div className="w-full space-y-1.5 bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs sm:text-sm font-bold text-amber-900">
          <div>① 号宝藏：{targets[0]?.clue}</div>
          <div>② 号宝藏：{targets[1]?.clue}</div>
        </div>
        <div className="grid grid-cols-3 gap-2 bg-amber-100/70 p-3 rounded-2xl border-2 border-amber-300">
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => {
              const pickIdx = coordPicks.findIndex(([pr, pc]) => pr === r && pc === c);
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  disabled={isDone}
                  onClick={() => clickBoard(r, c)}
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl border-2 font-black text-xl flex flex-col items-center justify-center transition-all active:scale-95 ${
                    pickIdx !== -1
                      ? "bg-amber-400 border-amber-600 text-white shadow"
                      : "bg-white border-amber-200 hover:bg-amber-50 text-slate-300"
                  }`}
                >
                  {pickIdx !== -1 ? (
                    <>
                      <span className="text-2xl leading-none">💎</span>
                      <span className="text-xs mt-0.5">{pickIdx === 0 ? "①" : "②"}</span>
                    </>
                  ) : (
                    "·"
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    );
  }

  return null;
}
