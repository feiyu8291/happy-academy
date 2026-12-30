import { BookOpen, Calculator, FlaskConical, Languages, Scissors } from "lucide-react";
import type { ActiveSubject } from "../SubjectSidebar";
import type { User } from "../../types";

interface Props {
  user: User;
  onSelectSubject: (subject: ActiveSubject) => void;
}

interface ModuleTile {
  key: ActiveSubject | "science_soon";
  title: string;
  sub: string;
  icon: typeof Calculator;
  iconBg: string;
  iconColor: string;
  border: string;
  disabled?: boolean;
}

const MODULE_TILES: ModuleTile[] = [
  {
    key: "math",
    title: "数学乐园",
    sub: "口算 · 思维 · 闯关",
    icon: Calculator,
    iconBg: "bg-sky-100",
    iconColor: "text-sky-600",
    border: "border-sky-200 active:border-sky-400",
  },
  {
    key: "english",
    title: "英语情景屋",
    sub: "拼读 · 听说 · 对话",
    icon: Languages,
    iconBg: "bg-emerald-100",
    iconColor: "text-emerald-600",
    border: "border-emerald-200 active:border-emerald-400",
  },
  {
    key: "chinese",
    title: "语文启蒙",
    sub: "拼音 · 古诗 · 识字",
    icon: BookOpen,
    iconBg: "bg-rose-100",
    iconColor: "text-rose-600",
    border: "border-rose-200 active:border-rose-400",
  },
  {
    key: "craft",
    title: "手工教程",
    sub: "折纸 · 剪贴 · 黏土",
    icon: Scissors,
    iconBg: "bg-amber-100",
    iconColor: "text-amber-600",
    border: "border-amber-200 active:border-amber-400",
  },
  {
    key: "science_soon",
    title: "科学探索",
    sub: "趣味实验 · 即将开放",
    icon: FlaskConical,
    iconBg: "bg-purple-50",
    iconColor: "text-purple-400",
    border: "border-slate-200",
    disabled: true,
  },
];

export function MobileHomeLobby({ user, onSelectSubject }: Props) {
  return (
    <div className="lg:hidden w-full max-w-3xl mx-auto px-4 pt-3 pb-6 space-y-3.5">
      {/* Compact User Level Strip */}
      <div className="bg-white/95 rounded-2xl px-3.5 py-2.5 shadow-xs border-2 border-amber-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center text-xl shrink-0">
            {user.avatar}
          </div>
          <span className="text-sm font-extrabold text-slate-800 truncate">{user.name}</span>
        </div>
        <div className="flex items-center gap-1 text-[11px] font-bold shrink-0">
          <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700">
            数 {user.subject_levels.math || "K1"}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
            英 {user.subject_levels.english || "K1"}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
            语 {user.subject_levels.chinese || "K1"}
          </span>
        </div>
      </div>

      {/* Vertical Scrollable Module Grid (2 cols on Mobile, dynamic on wider screens) */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,155px),1fr))] gap-3">
          {MODULE_TILES.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                disabled={item.disabled}
                onClick={() => {
                  if (!item.disabled && item.key !== "science_soon") {
                    onSelectSubject(item.key);
                  }
                }}
                className={`bg-white rounded-3xl p-4 border-3 ${item.border} shadow-xs flex flex-col items-center justify-center text-center gap-2 min-h-[118px] transition-all ${
                  item.disabled ? "opacity-60 cursor-not-allowed bg-slate-50/80" : "active:scale-95"
                }`}
              >
                <div className={`w-12 h-12 rounded-2xl ${item.iconBg} flex items-center justify-center`}>
                  <Icon className={`w-6 h-6 ${item.iconColor}`} />
                </div>
                <div>
                  <div className="text-base font-extrabold text-slate-800 leading-tight">{item.title}</div>
                  <div className="text-[11px] font-medium text-slate-400 mt-0.5">{item.sub}</div>
                </div>
              </button>
            );
          })}
      </div>
    </div>
  );
}
