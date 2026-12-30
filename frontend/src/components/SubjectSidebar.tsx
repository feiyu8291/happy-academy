import { BookOpen, Calculator, FlaskConical, Languages, Scissors } from "lucide-react";

export type ActiveSubject = "math" | "english" | "chinese" | "craft";

interface Props {
  activeSubject: ActiveSubject;
  onSelectSubject: (subject: ActiveSubject) => void;
}

export function SubjectSidebar({ activeSubject, onSelectSubject }: Props) {
  return (
    <aside className="hidden lg:flex learning-menu bg-white border-slate-200/80">
      <button
        onClick={() => onSelectSubject("math")}
        className={`learning-menu-item flex items-center gap-3 font-extrabold text-base transition-all active:scale-95 ${
          activeSubject === "math"
            ? "bg-sky-500 text-white shadow-md"
            : "text-slate-700 hover:bg-sky-50"
        }`}
      >
        <Calculator className="w-5 h-5 shrink-0" />
        <span>数学乐园</span>
      </button>

      <button
        onClick={() => onSelectSubject("english")}
        className={`learning-menu-item flex items-center gap-3 font-extrabold text-base transition-all active:scale-95 ${
          activeSubject === "english"
            ? "bg-emerald-500 text-white shadow-md"
            : "text-slate-700 hover:bg-emerald-50"
        }`}
      >
        <Languages className="w-5 h-5 shrink-0" />
        <span>英语情景屋</span>
      </button>

      <button
        onClick={() => onSelectSubject("chinese")}
        className={`learning-menu-item flex items-center gap-3 font-extrabold text-base transition-all active:scale-95 ${
          activeSubject === "chinese"
            ? "bg-rose-500 text-white shadow-md"
            : "text-slate-700 hover:bg-rose-50"
        }`}
      >
        <BookOpen className="w-5 h-5 shrink-0" />
        <span>语文启蒙</span>
      </button>

      <button
        onClick={() => onSelectSubject("craft")}
        className={`learning-menu-item flex items-center gap-3 font-extrabold text-base transition-all active:scale-95 ${
          activeSubject === "craft"
            ? "bg-amber-500 text-white shadow-md"
            : "text-slate-700 hover:bg-amber-50"
        }`}
      >
        <Scissors className="w-5 h-5 shrink-0" />
        <span>手工教程</span>
      </button>

      <div
        className="learning-menu-item flex items-center gap-3 font-bold text-sm text-slate-400 bg-slate-50/70 cursor-not-allowed"
        title="即将开放"
      >
        <FlaskConical className="w-5 h-5 shrink-0 text-purple-300" />
        <span>科学探索</span>
        <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-500 hidden md:inline">
          预留
        </span>
      </div>
    </aside>
  );
}
