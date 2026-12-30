import { Grid3X3 } from "lucide-react";

export type MathActivityType = "mixed" | "sense" | "arithmetic" | "muldiv" | "geometry" | "logic_life" | "skills_olympiad";

interface Props {
  mathLevel?: string;
  onSelectActivity: (type: MathActivityType) => void;
  onOpenFormulaWall: () => void;
}

const MATH_CARDS: {
  key: MathActivityType;
  title: string;
  desc: string;
  emoji: string;
  border: string;
}[] = [
  { key: "mixed", title: "综合闯关", desc: "智能混合练习", emoji: "🌟", border: "border-sky-200 hover:border-sky-400" },
  { key: "sense", title: "数感与比较", desc: "点数·喂食·比大小", emoji: "🧸", border: "border-amber-200 hover:border-amber-400" },
  { key: "arithmetic", title: "加减与数列", desc: "加减口算·找规律", emoji: "➕", border: "border-emerald-200 hover:border-emerald-400" },
  { key: "muldiv", title: "乘除乐园", desc: "乘法口诀·平均分", emoji: "✖️", border: "border-rose-200 hover:border-rose-400" },
  { key: "geometry", title: "几何与空间", desc: "图形·拼图·对称方位", emoji: "🔷", border: "border-cyan-200 hover:border-cyan-400" },
  { key: "logic_life", title: "逻辑与生活", desc: "时钟·找零·数独推理", emoji: "🧠", border: "border-purple-200 hover:border-purple-400" },
  { key: "skills_olympiad", title: "技巧与奥数", desc: "小初高阶·奥数专题", emoji: "🏆", border: "border-indigo-200 hover:border-indigo-400" },
];

export function MathLobby({ onSelectActivity, onOpenFormulaWall }: Props) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={onOpenFormulaWall}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-100/90 hover:bg-amber-200 text-amber-900 font-bold text-xs sm:text-sm active:scale-95 transition-all"
        >
          <Grid3X3 className="w-4 h-4" />
          九九乘法口诀墙
        </button>
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-3 sm:gap-4">
        {MATH_CARDS.map((c) => (
          <button
            key={c.key}
            onClick={() => onSelectActivity(c.key)}
            className={`bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 shadow-xs hover:shadow-lg border-2 sm:border-3 ${c.border} transition-all active:scale-95 flex items-center gap-3 text-left min-h-[72px] sm:min-h-[84px]`}
          >
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-sky-50 flex items-center justify-center text-2xl shrink-0">
              {c.emoji}
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <h2 className="text-sm lg:text-base font-extrabold text-slate-800 leading-snug truncate">
                {c.title}
              </h2>
              <p className="text-slate-500 text-xs truncate">{c.desc}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
