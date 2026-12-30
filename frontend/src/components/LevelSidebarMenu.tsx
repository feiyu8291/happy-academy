export interface LevelSidebarItem {
  code: string;
  label: string;
  sub: string;
}

type Accent = "sky" | "emerald" | "rose" | "indigo" | "amber";

interface Props {
  items: LevelSidebarItem[];
  activeCode: string;
  onSelect: (code: string) => void;
  accent?: Accent;
  title?: string;
}

const ACCENT_MAP: Record<
  Accent,
  {
    asideBorder: string;
    mobileActive: string;
    mobileSubActive: string;
    desktopActive: string;
    desktopHover: string;
    badgeIdle: string;
  }
> = {
  sky: {
    asideBorder: "border-sky-100/90",
    mobileActive: "bg-white text-sky-600 border-l-4 border-sky-500",
    mobileSubActive: "text-sky-500",
    desktopActive:
      "lg:border-l-0 lg:bg-gradient-to-r lg:from-sky-500 lg:to-blue-500 lg:text-white lg:shadow-md lg:shadow-sky-200/60",
    desktopHover: "lg:hover:bg-sky-50/90 lg:hover:text-sky-700",
    badgeIdle: "bg-sky-50 text-sky-700 border border-sky-100",
  },
  emerald: {
    asideBorder: "border-emerald-100/90",
    mobileActive: "bg-white text-emerald-600 border-l-4 border-emerald-500",
    mobileSubActive: "text-emerald-500",
    desktopActive:
      "lg:border-l-0 lg:bg-gradient-to-r lg:from-emerald-500 lg:to-teal-500 lg:text-white lg:shadow-md lg:shadow-emerald-200/60",
    desktopHover: "lg:hover:bg-emerald-50/90 lg:hover:text-emerald-700",
    badgeIdle: "bg-emerald-50 text-emerald-700 border border-emerald-100",
  },
  rose: {
    asideBorder: "border-rose-100/90",
    mobileActive: "bg-white text-rose-600 border-l-4 border-rose-500",
    mobileSubActive: "text-rose-500",
    desktopActive:
      "lg:border-l-0 lg:bg-gradient-to-r lg:from-rose-500 lg:to-pink-500 lg:text-white lg:shadow-md lg:shadow-rose-200/60",
    desktopHover: "lg:hover:bg-rose-50/90 lg:hover:text-rose-700",
    badgeIdle: "bg-rose-50 text-rose-700 border border-rose-100",
  },
  indigo: {
    asideBorder: "border-indigo-100/90",
    mobileActive: "bg-white text-indigo-600 border-l-4 border-indigo-500",
    mobileSubActive: "text-indigo-500",
    desktopActive:
      "lg:border-l-0 lg:bg-gradient-to-r lg:from-indigo-500 lg:to-violet-500 lg:text-white lg:shadow-md lg:shadow-indigo-200/60",
    desktopHover: "lg:hover:bg-indigo-50/90 lg:hover:text-indigo-700",
    badgeIdle: "bg-indigo-50 text-indigo-700 border border-indigo-100",
  },
  amber: {
    asideBorder: "border-amber-100/90",
    mobileActive: "bg-white text-amber-600 border-l-4 border-amber-500",
    mobileSubActive: "text-amber-500",
    desktopActive:
      "lg:border-l-0 lg:bg-gradient-to-r lg:from-amber-500 lg:to-orange-500 lg:text-white lg:shadow-md lg:shadow-amber-200/60",
    desktopHover: "lg:hover:bg-amber-50/90 lg:hover:text-amber-700",
    badgeIdle: "bg-amber-50 text-amber-700 border border-amber-100",
  },
};

export function LevelSidebarMenu({
  items,
  activeCode,
  onSelect,
  accent = "sky",
  title = "学段筛选",
}: Props) {
  const theme = ACCENT_MAP[accent];

  return (
    <aside className={`learning-menu bg-slate-50/90 lg:bg-white/95 ${theme.asideBorder}`}>
      {title && (
        <div className="hidden lg:flex items-center justify-between px-2.5 pt-1 pb-1 text-[11px] font-extrabold tracking-wider text-slate-400">
          <span>{title}</span>
          <span>{items.length} 项</span>
        </div>
      )}
      {items.map((item) => {
        const active = activeCode === item.code;
        const compactBadge = item.label.length <= 4;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => onSelect(item.code)}
            className={`learning-menu-item transition-all active:scale-95 flex flex-col items-center justify-center gap-0.5 lg:flex-row lg:items-center lg:justify-between lg:gap-2 ${
              active
                ? `${theme.mobileActive} ${theme.desktopActive}`
                : `bg-transparent text-slate-600 ${theme.desktopHover} lg:text-slate-700`
            }`}
          >
            {/* Mobile / Tablet (< lg) */}
            <span className="lg:hidden text-xs sm:text-sm font-extrabold leading-tight whitespace-nowrap">
              {item.label}
            </span>
            <span
              className={`lg:hidden text-[10px] font-medium leading-tight ${
                active ? theme.mobileSubActive : "text-slate-400"
              }`}
            >
              {item.sub}
            </span>

            {/* Desktop (>= lg): sleek badge + label + active dot */}
            <div className="hidden lg:flex items-center gap-2.5 min-w-0">
              {compactBadge ? (
                <>
                  <span
                    className={`inline-flex items-center justify-center min-w-[2.45rem] h-7 px-1.5 rounded-xl text-xs font-black tracking-tight shrink-0 transition-colors ${
                      active ? "bg-white/25 text-white" : theme.badgeIdle
                    }`}
                  >
                    {item.label}
                  </span>
                  <span
                    className={`text-sm font-bold truncate ${
                      active ? "text-white" : "text-slate-600"
                    }`}
                  >
                    {item.sub}
                  </span>
                </>
              ) : (
                <span
                  className={`text-sm font-extrabold truncate pl-1 ${
                    active ? "text-white" : "text-slate-700"
                  }`}
                >
                  {item.label}
                </span>
              )}
            </div>
            <span
              aria-hidden="true"
              className={`hidden lg:block w-1.5 h-1.5 rounded-full shrink-0 transition-opacity ${
                active ? "bg-white opacity-100" : "opacity-0"
              }`}
            />
          </button>
        );
      })}
    </aside>
  );
}
