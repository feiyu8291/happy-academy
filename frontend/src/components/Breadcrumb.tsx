import { ChevronRight, Home } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

interface Props {
  items: BreadcrumbItem[];
}

export function Breadcrumb({ items }: Props) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="w-full flex flex-wrap items-center gap-1 text-xs sm:text-sm font-bold text-slate-500"
    >
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <div key={idx} className="flex items-center gap-1">
            {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />}
            {item.onClick && !isLast ? (
              <button
                type="button"
                onClick={item.onClick}
                className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/80 hover:bg-white text-slate-600 hover:text-sky-600 shadow-2xs border border-slate-200/70 active:scale-95 transition-all"
              >
                {idx === 0 && <Home className="w-3.5 h-3.5" />}
                <span>{item.label}</span>
              </button>
            ) : (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-lg text-slate-800 font-extrabold">
                {idx === 0 && <Home className="w-3.5 h-3.5" />}
                <span>{item.label}</span>
              </span>
            )}
          </div>
        );
      })}
    </nav>
  );
}
