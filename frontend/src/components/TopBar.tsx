import { useEffect, useRef, useState } from "react";
import { BookX, ChevronDown, Eye, Flame, LogOut, Settings, Sparkles, Star, Trophy, UserPlus } from "lucide-react";
import type { SavedAccount } from "../api";
import type { User } from "../types";

const ENG_DISPLAY: Record<string, string> = {
  "Pre-A1-0": "K2",
  "Pre-A1-1": "K3",
};

const MATH_DISPLAY: Record<string, string> = {
  K0: "K1",
};

interface Props {
  user: User;
  savedAccounts?: SavedAccount[];
  streak?: number;
  todayCheckedIn?: boolean;
  studySeconds?: number;
  isResting?: boolean;
  onGoHome: () => void;
  onOpenCheckin: () => void;
  onOpenStickers?: () => void;
  onOpenProgress: () => void;
  onOpenWrongBook: () => void;
  onOpenSettings: () => void;
  onSwitchAccount?: (acc: SavedAccount) => void;
  onAddAccount?: () => void;
  onLogout: () => void;
}

export function TopBar({
  user,
  savedAccounts = [],
  streak = 0,
  todayCheckedIn = false,
  studySeconds = 0,
  isResting = false,
  onGoHome,
  onOpenCheckin,
  onOpenStickers,
  onOpenProgress,
  onOpenWrongBook,
  onOpenSettings,
  onSwitchAccount,
  onAddAccount,
  onLogout,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const rawMath = user.subject_levels.math || "K1";
  const mathDisplay = MATH_DISPLAY[rawMath] || rawMath;
  const rawEng = user.subject_levels.english || "K1";
  const engDisplay = ENG_DISPLAY[rawEng] || rawEng;
  const rawCn = user.subject_levels.chinese || "K1";
  const cnDisplay = MATH_DISPLAY[rawCn] || rawCn;

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <header className="w-full h-14 bg-white/95 backdrop-blur border-b border-amber-100 px-3 sm:px-6 sticky top-0 z-[45] shadow-xs flex items-center max-[400px]:px-2">
      <div className="w-full max-w-6xl mx-auto flex items-center justify-between gap-2 max-[400px]:gap-1">
        {/* Left: Brand / Home Button */}
        <button
          type="button"
          onClick={onGoHome}
          title="回到学习大厅"
          className="group relative flex items-center gap-2 px-2.5 py-1.5 rounded-2xl hover:bg-sky-50 active:scale-95 transition-all shrink-0 max-[400px]:gap-1 max-[400px]:px-1"
        >
          <img src="/favicon.svg" alt="快乐学园" className="w-8 h-8 rounded-xl shrink-0" />
          <span className="font-extrabold text-slate-800 text-base sm:text-lg tracking-tight">
            快乐学园
          </span>
          <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-0 top-full mt-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-white text-xs font-medium whitespace-nowrap z-50">
            回到学习大厅
          </span>
        </button>

        {/* Right: Quick Tools + User Avatar Dropdown */}
        <div className="flex items-center gap-2 shrink-0 max-[400px]:gap-1">
          {!isResting && (() => {
            const remaining = Math.max(0, 20 * 60 - studySeconds);
            const usedMin = Math.floor(studySeconds / 60);
            const isSoon = remaining <= 120;
            const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
            const ss = String(remaining % 60).padStart(2, "0");
            return (
              <div
                title={`本轮已连续学习 ${usedMin} 分钟（满 20 分钟自动休息 10 分钟）`}
                className={`hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-extrabold ${
                  isSoon ? "bg-amber-100 text-amber-800 ring-1 ring-amber-300" : "bg-emerald-50 text-emerald-700"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{isSoon ? `${mm}:${ss}` : `${usedMin}/20分`}</span>
              </div>
            );
          })()}

          <button
            type="button"
            onClick={onOpenCheckin}
            title="每日打卡与连胜勋章"
            className={`hidden lg:flex group relative items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-extrabold active:scale-95 transition-all ${
              todayCheckedIn
                ? "bg-orange-100 text-orange-700 hover:bg-orange-200"
                : "bg-orange-50 text-orange-600 hover:bg-orange-100 ring-1 ring-orange-200"
            }`}
          >
            <Flame className={`w-4 h-4 ${todayCheckedIn ? "fill-orange-500 text-orange-600" : "text-orange-500"}`} />
            <span>{streak}天</span>
            {!todayCheckedIn && <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />}
          </button>

          <button
            type="button"
            onClick={onOpenProgress}
            title="学习记录与考级"
            className="hidden lg:flex group relative p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 active:scale-95 transition-all"
          >
            <Trophy className="w-4 h-4" />
            <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute right-0 top-full mt-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-white text-xs font-medium whitespace-nowrap z-50">
              学习记录与考级
            </span>
          </button>

          {onOpenStickers && (
            <button
              type="button"
              onClick={onOpenStickers}
              title="我的贴纸图鉴"
              className="hidden lg:flex group relative p-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-600 active:scale-95 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute right-0 top-full mt-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-white text-xs font-medium whitespace-nowrap z-50">
                我的贴纸图鉴
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenWrongBook}
            title="错题本（针对性重练）"
            className="hidden lg:flex group relative p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 active:scale-95 transition-all"
          >
            <BookX className="w-4 h-4" />
            <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute right-0 top-full mt-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-white text-xs font-medium whitespace-nowrap z-50">
              错题本（针对性重练）
            </span>
          </button>

          {/* Compact Stars Badge for Mobile & Pad (< lg) */}
          <span className="lg:hidden flex items-center gap-1 bg-yellow-100 text-amber-800 px-2.5 py-1 rounded-full text-xs font-extrabold shrink-0">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            {user.stars}
          </span>

          {/* Desktop User Avatar & Info Dropdown (>= lg) */}
          <div className="hidden lg:block relative pl-1 border-l border-slate-200" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              title="资料设置与切换账号"
              className="group relative flex items-center gap-2 px-2 py-1 rounded-2xl hover:bg-amber-50/70 active:scale-95 transition-all max-[400px]:gap-1 max-[400px]:px-1"
            >
              <div className="size-9 rounded-full bg-amber-100 flex items-center justify-center text-xl shrink-0 max-[400px]:size-8">
                {user.avatar}
              </div>
              <span className="font-extrabold text-slate-800 text-base truncate max-w-[76px] sm:max-w-none max-[400px]:sr-only">
                {user.name}
              </span>
              <span className="flex items-center gap-0.5 bg-yellow-100 text-amber-800 px-2 py-0.5 rounded-full text-xs font-extrabold shrink-0">
                <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                {user.stars}
              </span>
              <div className="hidden lg:flex items-center gap-1 text-[11px] font-medium opacity-85">
                <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700">数 {mathDisplay}</span>
                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">英 {engDisplay}</span>
                <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700">语 {cnDisplay}</span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute right-0 top-full mt-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-white text-xs font-medium whitespace-nowrap z-50">
                资料设置与切换账号
              </span>
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSettings();
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                >
                  <Settings className="w-4 h-4 text-sky-600" />
                  资料与设置
                </button>

                {savedAccounts.filter((a) => a.id !== user.id).length > 0 && (
                  <div className="my-1 pt-1.5 border-t border-slate-100">
                    <div className="px-4 py-1 text-[11px] font-bold text-slate-400">快速切换账号</div>
                    {savedAccounts
                      .filter((a) => a.id !== user.id)
                      .map((acc) => (
                        <button
                          key={acc.id}
                          onClick={() => {
                            setMenuOpen(false);
                            onSwitchAccount?.(acc);
                          }}
                          className="w-full px-4 py-2 text-left text-sm font-bold text-slate-700 hover:bg-amber-50 flex items-center justify-between gap-2"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className="text-lg shrink-0">{acc.avatar}</span>
                            <span className="truncate">{acc.name}</span>
                          </span>
                          <span className="text-xs text-amber-600 shrink-0">⭐{acc.stars}</span>
                        </button>
                      ))}
                  </div>
                )}

                <div className="my-1 pt-1 border-t border-slate-100">
                  {onAddAccount && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onAddAccount();
                      }}
                      className="w-full px-4 py-2 text-left text-sm font-bold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2"
                    >
                      <UserPlus className="w-4 h-4" />
                      添加其他账号
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full px-4 py-2 text-left text-sm font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    退出当前账号
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
