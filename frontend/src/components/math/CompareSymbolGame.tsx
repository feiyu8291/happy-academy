import { useEffect, useRef, useState, type ReactNode } from "react";
import { COMPARE_OPTION_META } from "../../utils/mathCompare";

interface Props {
  leftNode: ReactNode;
  rightNode: ReactNode;
  leftVal?: number;
  rightVal?: number;
  options: (number | string)[];
  answer: string;
  feedback: "correct" | "wrong" | null;
  wrongAttempts?: (number | string)[];
  onAnswer: (chosen: string) => void;
}

export function CompareSymbolGame({
  leftNode,
  rightNode,
  leftVal,
  rightVal,
  options,
  answer,
  feedback,
  wrongAttempts = [],
  onAnswer,
}: Props) {
  const dropRef = useRef<HTMLDivElement | null>(null);
  const optRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [dragState, setDragState] = useState<{
    sym: string;
    startX: number;
    startY: number;
    x: number;
    y: number;
    moved: boolean;
    hovering: boolean;
  } | null>(null);

  const [flyAnim, setFlyAnim] = useState<{
    sym: string;
    x: number;
    y: number;
    targetX: number;
    targetY: number;
    landed: boolean;
  } | null>(null);
  const [boxRevealed, setBoxRevealed] = useState(false);

  const isSolved = feedback === "correct";

  // Reset flight state when question changes
  useEffect(() => {
    if (!isSolved) {
      setFlyAnim(null);
      setBoxRevealed(false);
    }
  }, [isSolved, answer]);

  const launchFlyIntoBox = (sym: string, fromX: number, fromY: number) => {
    const dropEl = dropRef.current;
    if (dropEl) {
      const dr = dropEl.getBoundingClientRect();
      const tx = dr.left + dr.width / 2;
      const ty = dr.top + dr.height / 2;
      setBoxRevealed(false);
      setFlyAnim({ sym, x: fromX, y: fromY, targetX: tx, targetY: ty, landed: false });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setFlyAnim((prev) => (prev ? { ...prev, x: tx, y: ty, landed: true } : null));
        });
      });
      window.setTimeout(() => {
        setBoxRevealed(true);
        setFlyAnim(null);
      }, 650);
    } else {
      setBoxRevealed(true);
    }
    onAnswer(sym);
  };

  useEffect(() => {
    if (!dragState) return;
    const isOverDrop = (cx: number, cy: number) => {
      const el = dropRef.current;
      if (!el) return false;
      const r = el.getBoundingClientRect();
      const pad = 26;
      return cx >= r.left - pad && cx <= r.right + pad && cy >= r.top - pad && cy <= r.bottom + pad;
    };
    const onMove = (e: PointerEvent) => {
      const moved = dragState.moved || Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY) > 8;
      const hovering = moved && isOverDrop(e.clientX, e.clientY);
      setDragState((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY, moved, hovering } : null));
    };
    const onUp = (e: PointerEvent) => {
      const moved = dragState.moved || Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY) > 8;
      const droppedOnZone = moved && isOverDrop(e.clientX, e.clientY);
      const sym = dragState.sym;
      const releaseX = e.clientX;
      const releaseY = e.clientY;
      setDragState(null);

      if (droppedOnZone) {
        if (sym === answer) {
          launchFlyIntoBox(sym, releaseX, releaseY);
        } else {
          onAnswer(sym);
        }
      } else if (!moved) {
        const btn = optRefs.current[sym];
        const br = btn?.getBoundingClientRect();
        const cx = br ? br.left + br.width / 2 : releaseX;
        const cy = br ? br.top + br.height / 2 : releaseY;
        if (sym === answer) {
          launchFlyIntoBox(sym, cx, cy);
        } else {
          onAnswer(sym);
        }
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragState, answer, onAnswer]);

  const showLanded = isSolved && (boxRevealed || !flyAnim);

  const tiltCls =
    showLanded && leftVal !== undefined && rightVal !== undefined
      ? leftVal > rightVal
        ? "bg-emerald-400 -rotate-6"
        : leftVal < rightVal
          ? "bg-emerald-400 rotate-6"
          : "bg-emerald-400 rotate-0"
      : "bg-sky-200 rotate-0";

  return (
    <div className="w-full max-w-2xl flex flex-col items-center select-none">
      <div className="w-full bg-sky-50 rounded-3xl p-5 sm:p-7 border-2 border-sky-100 space-y-4">
        <div className="flex items-center justify-center gap-4 sm:gap-6">
          <div className="flex-1 flex flex-col items-center justify-center text-center min-w-0">{leftNode}</div>

          <div
            ref={dropRef}
            className={`w-20 h-20 rounded-2xl border-2 flex items-center justify-center text-4xl font-black shrink-0 transition-all duration-500 ${
              showLanded
                ? "bg-emerald-500 border-emerald-600 text-white shadow-lg scale-110"
                : dragState?.hovering
                  ? "bg-sky-100 border-sky-500 ring-4 ring-sky-300 scale-110 text-sky-700"
                  : "bg-white border-dashed border-sky-400 text-sky-600"
            }`}
          >
            {showLanded ? answer : dragState?.hovering ? dragState.sym : "?"}
          </div>

          <div className="flex-1 flex flex-col items-center justify-center text-center min-w-0">{rightNode}</div>
        </div>

        <div className="flex flex-col items-center pt-1">
          <div className={`w-56 sm:w-64 h-2.5 rounded-full transition-transform duration-700 ${tiltCls}`} />
          <div className="w-0 h-0 border-l-[8px] border-r-[8px] border-b-[10px] border-l-transparent border-r-transparent border-b-sky-400" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 w-full mt-4">
        {options.map((opt) => {
          const sym = String(opt);
          const meta = COMPARE_OPTION_META[sym];
          const isAnswer = sym === answer;
          const isWrongTried = wrongAttempts.some((w) => String(w) === sym);
          const isDraggingThis = dragState?.moved && dragState.sym === sym;
          const isDimmedOut = isSolved && !isAnswer;
          return (
            <button
              key={sym}
              ref={(el) => {
                optRefs.current[sym] = el;
              }}
              type="button"
              disabled={isSolved || isWrongTried}
              onPointerDown={(e) => {
                if (isSolved || isWrongTried) return;
                e.preventDefault();
                setDragState({
                  sym,
                  startX: e.clientX,
                  startY: e.clientY,
                  x: e.clientX,
                  y: e.clientY,
                  moved: false,
                  hovering: false,
                });
              }}
              className={`touch-none relative py-4 sm:py-5 px-3 rounded-2xl font-extrabold transition-all duration-700 flex flex-col items-center justify-center ${
                isSolved && isAnswer
                  ? "bg-emerald-500 text-white ring-4 ring-emerald-200 scale-105 shadow-lg"
                  : isDimmedOut
                    ? "bg-slate-100 border-2 border-dashed border-slate-300 text-slate-400 opacity-30 scale-90 shadow-none"
                    : isDraggingThis
                      ? "opacity-30 scale-95 bg-sky-200 text-sky-700 shadow-none"
                      : isWrongTried
                        ? "bg-rose-500 text-white ring-4 ring-rose-200 opacity-85 cursor-default"
                        : "bg-sky-500 hover:bg-sky-600 text-white shadow-md cursor-grab active:cursor-grabbing active:scale-95"
              }`}
            >
              {isSolved && isAnswer && <span className="absolute top-1.5 right-2.5 text-sm font-black">✓</span>}
              {isWrongTried && <span className="absolute top-1.5 right-2.5 text-sm font-black">✕</span>}
              <span className="text-2xl sm:text-3xl font-black leading-none">{sym}</span>
              {meta && (
                <span className="text-[11px] font-bold opacity-90 mt-1 leading-tight">
                  {meta.label} · {meta.hint}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {dragState?.moved && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-2xl bg-sky-500 text-white shadow-2xl border-2 border-white flex items-center justify-center text-3xl font-black scale-110"
          style={{ left: dragState.x, top: dragState.y }}
        >
          {dragState.sym}
        </div>
      )}

      {flyAnim && (
        <div
          className={`fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-2xl bg-emerald-500 text-white shadow-2xl border-2 border-white flex items-center justify-center text-3xl font-black transition-all duration-[650ms] ease-in-out ${
            flyAnim.landed ? "scale-110" : "scale-125"
          }`}
          style={{ left: flyAnim.x, top: flyAnim.y }}
        >
          {flyAnim.sym}
        </div>
      )}
    </div>
  );
}
