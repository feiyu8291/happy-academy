import { ChevronRight, Flame, LogOut, Settings, Sparkles, Star, Ticket, Trophy, UserPlus } from "lucide-react";
import type { SavedAccount } from "../../api";
import type { CheckinBadge, User } from "../../types";

interface Props {
  user: User;
  savedAccounts: SavedAccount[];
  streak: number;
  makeupCards?: number;
  maxMakeupCards?: number;
  badges?: CheckinBadge[];
  onOpenCheckin: () => void;
  onOpenStickers: () => void;
  onOpenProgress: () => void;
  onOpenSettings: () => void;
  onSwitchAccount: (acc: SavedAccount) => void;
  onAddAccount: () => void;
  onLogout: () => void;
}

export function MobileProfilePage({
  user,
  savedAccounts,
  streak,
  makeupCards = 0,
  maxMakeupCards = 3,
  badges = [],
  onOpenCheckin,
  onOpenStickers,
  onOpenProgress,
  onOpenSettings,
  onSwitchAccount,
  onAddAccount,
  onLogout,
}: Props) {
  const unlockedBadges = badges.filter((b) => b.unlocked);
  const currentBadge = unlockedBadges[unlockedBadges.length - 1] || null;

  return (
    <div className="lg:hidden w-full max-w-2xl mx-auto px-4 pt-3.5 pb-6 space-y-3.5">
      {/* User Card */}
      <div className="bg-white rounded-3xl p-4 shadow-xs border-2 border-amber-100 space-y-3">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center text-3xl shrink-0">
            {user.avatar}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-lg font-extrabold text-slate-800 truncate">{user.name}</h2>
              <button
                type="button"
                onClick={onOpenCheckin}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold active:scale-95"
              >
                <span>{currentBadge ? currentBadge.emoji : "🌱"}</span>
                <span>{currentBadge ? currentBadge.title : "成长新手"}</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px] font-bold">
              <span className="px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700">数 {user.subject_levels.math || "K1"}</span>
              <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700">英 {user.subject_levels.english || "K1"}</span>
              <span className="px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700">语 {user.subject_levels.chinese || "K1"}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-100">
          <button
            type="button"
            onClick={onOpenCheckin}
            className="rounded-2xl bg-orange-50/70 py-2 px-2 flex flex-col items-center active:scale-95"
          >
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-orange-600">
              <Flame className="w-3.5 h-3.5" />
              {streak} 天
            </span>
            <span className="text-[10px] font-bold text-slate-400 mt-0.5">连续打卡</span>
          </button>
          <button
            type="button"
            onClick={onOpenCheckin}
            className="rounded-2xl bg-sky-50/70 py-2 px-2 flex flex-col items-center active:scale-95"
          >
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-sky-600">
              <Ticket className="w-3.5 h-3.5" />
              {makeupCards}/{maxMakeupCards}
            </span>
            <span className="text-[10px] font-bold text-slate-400 mt-0.5">补卡券</span>
          </button>
          <div className="rounded-2xl bg-amber-50/70 py-2 px-2 flex flex-col items-center">
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-600">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              {user.stars}
            </span>
            <span className="text-[10px] font-bold text-slate-400 mt-0.5">我的星星</span>
          </div>
        </div>
      </div>

      {/* Quick Feature List */}
      <div className="bg-white rounded-3xl border-2 border-slate-100 overflow-hidden divide-y divide-slate-100 shadow-xs">
        <button
          type="button"
          onClick={onOpenStickers}
          className="w-full px-4 py-3.5 flex items-center gap-3 active:bg-slate-50 text-left"
        >
          <div className="w-10 h-10 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="flex-1 font-extrabold text-slate-800 text-sm">我的贴纸图鉴</div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onOpenProgress}
          className="w-full px-4 py-3.5 flex items-center gap-3 active:bg-slate-50 text-left"
        >
          <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="flex-1 font-extrabold text-slate-800 text-sm">学习记录与考级</div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full px-4 py-3.5 flex items-center gap-3 active:bg-slate-50 text-left"
        >
          <div className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
            <Settings className="w-5 h-5" />
          </div>
          <div className="flex-1 font-extrabold text-slate-800 text-sm">资料与年级设置</div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>
      </div>

      {/* Account Switcher */}
      <div className="bg-white rounded-3xl p-4 border-2 border-slate-100 shadow-xs space-y-2.5">
        <div className="text-xs font-extrabold text-slate-500">切换账号</div>
        <div className="grid grid-cols-2 gap-2">
          {savedAccounts.map((acc) => {
            const isCur = acc.id === user.id;
            return (
              <button
                key={acc.id}
                type="button"
                disabled={isCur}
                onClick={() => onSwitchAccount(acc)}
                className={`p-2.5 rounded-2xl border-2 flex items-center gap-2 text-left transition-all ${
                  isCur
                    ? "bg-amber-50 border-amber-300 text-amber-900"
                    : "bg-slate-50 border-slate-200 text-slate-700 active:scale-95"
                }`}
              >
                <span className="text-2xl shrink-0">{acc.avatar}</span>
                <span className="text-xs font-extrabold truncate">{acc.name}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={onAddAccount}
            className="p-2.5 rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50/50 text-sky-700 flex items-center justify-center gap-1.5 text-xs font-extrabold active:scale-95"
          >
            <UserPlus className="w-4 h-4" />
            <span>添加账号</span>
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onLogout}
        className="w-full py-3.5 rounded-2xl bg-rose-50 text-rose-600 font-extrabold text-sm flex items-center justify-center gap-2 border border-rose-200 active:scale-95"
      >
        <LogOut className="w-4 h-4" />
        <span>退出当前账号</span>
      </button>
    </div>
  );
}
