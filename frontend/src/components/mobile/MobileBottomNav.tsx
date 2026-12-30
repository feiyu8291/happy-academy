import { BookOpen, BookX, Flame, User as UserIcon } from "lucide-react";

export type MobileTab = "study" | "checkin" | "wrongbook" | "profile";

interface Props {
  activeTab: MobileTab;
  todayCheckedIn: boolean;
  onSelectTab: (tab: MobileTab) => void;
}

export function MobileBottomNav({ activeTab, todayCheckedIn, onSelectTab }: Props) {
  const items: {
    key: MobileTab;
    label: string;
    icon: typeof BookOpen;
    activeColor: string;
    badgeDot?: boolean;
  }[] = [
    { key: "study", label: "学习", icon: BookOpen, activeColor: "text-sky-600" },
    { key: "checkin", label: "打卡", icon: Flame, activeColor: "text-orange-600", badgeDot: !todayCheckedIn },
    { key: "wrongbook", label: "错题本", icon: BookX, activeColor: "text-rose-600" },
    { key: "profile", label: "我的", icon: UserIcon, activeColor: "text-amber-600" },
  ];

  return (
    <nav
      aria-label="移动端底部导航"
      className="mobile-bottom-nav lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4 h-15">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectTab(item.key)}
              className={`relative flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all ${
                active ? `${item.activeColor} font-extrabold` : "text-slate-400 font-bold"
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${active ? "scale-110" : ""} transition-transform`} />
                {item.badgeDot && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                )}
              </div>
              <span className="text-[11px] leading-tight">{item.label}</span>
              {active && (
                <span className="absolute top-0 w-8 h-0.5 rounded-full bg-current" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
