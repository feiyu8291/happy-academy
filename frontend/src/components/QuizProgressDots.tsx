export type QuestionTrackStatus = "pending" | "correct" | "wrong" | "fixed";

interface Props {
  total: number;
  currentIndex: number;
  statuses: QuestionTrackStatus[];
  onSelectIndex?: (idx: number) => void;
  accentColor?: "sky" | "rose" | "emerald";
}

export function QuizProgressDots({
  total,
  currentIndex,
  statuses,
  onSelectIndex,
  accentColor = "sky",
}: Props) {
  if (total <= 0) return null;

  const ringCls =
    accentColor === "rose"
      ? "ring-2 ring-rose-500 ring-offset-1"
      : accentColor === "emerald"
        ? "ring-2 ring-emerald-500 ring-offset-1"
        : "ring-2 ring-sky-500 ring-offset-1";

  return (
    <div className="w-full max-w-3xl mb-1.5 sm:mb-3 flex flex-col items-center gap-1.5">
      <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
        {Array.from({ length: total }).map((_, idx) => {
          const st = statuses[idx] || "pending";
          const isCur = idx === currentIndex;
          const colorCls =
            st === "correct"
              ? "bg-emerald-500 text-white border-emerald-600"
              : st === "fixed"
                ? "bg-amber-400 text-slate-900 border-amber-500"
                : st === "wrong"
                  ? "bg-rose-500 text-white border-rose-600"
                  : "bg-white text-slate-500 border-slate-200 hover:border-slate-300";

          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectIndex?.(idx)}
              title={`第 ${idx + 1} 题`}
              className={`w-6 h-6 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl border text-[11px] sm:text-xs font-extrabold flex items-center justify-center transition-all active:scale-90 ${colorCls} ${
                isCur ? `${ringCls} scale-105` : ""
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
