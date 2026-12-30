import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { Breadcrumb, type BreadcrumbItem } from "./Breadcrumb";

interface Props {
  breadcrumbs: BreadcrumbItem[];
  sidebar?: ReactNode;
  mobileSplitSidebar?: boolean;
  alignBreadcrumbWithContent?: boolean;
  stickyTopClass?: string;
  children?: ReactNode;
  className?: string;
}

const frameClass = "mx-auto w-full max-w-6xl px-3 sm:px-6";
const columnsClass = "grid grid-cols-1 items-start gap-4 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-6";
const splitColumnsClass = "grid grid-cols-[4.75rem_minmax(0,1fr)] md:grid-cols-[9rem_minmax(0,1fr)] lg:grid-cols-[13rem_minmax(0,1fr)] items-start gap-2.5 md:gap-4 lg:gap-6";

/**
 * Shared page shell rendering a unified sticky breadcrumb strip on desktop (>= lg),
 * and a clean compact back bar on mobile/tablet (< lg) only when nested inside a subject/quiz.
 */
export function LearningLayout({
  breadcrumbs,
  sidebar,
  mobileSplitSidebar = false,
  alignBreadcrumbWithContent,
  stickyTopClass = "top-14",
  children,
  className = "",
}: Props) {
  const alignWithColumn = Boolean(sidebar) || Boolean(alignBreadcrumbWithContent);
  const activeColsClass = mobileSplitSidebar ? splitColumnsClass : columnsClass;
  const currentItem = breadcrumbs[breadcrumbs.length - 1];
  const prevItem = breadcrumbs.length >= 2 ? breadcrumbs[breadcrumbs.length - 2] : undefined;
  const showMobileBack =
    Boolean(prevItem?.onClick) &&
    (breadcrumbs.length > 2 || Boolean(sidebar) || Boolean(alignBreadcrumbWithContent));

  const breadcrumbBar = (
    <>
      <div className={`hidden lg:block sticky ${stickyTopClass} z-20 w-full bg-white/80 backdrop-blur-md border-b border-slate-200/60`}>
        <div className={alignWithColumn ? `${frameClass} ${columnsClass} py-1.5` : `${frameClass} py-1.5`}>
          <div className={alignWithColumn ? "lg:col-start-2" : undefined}>
            <Breadcrumb items={breadcrumbs} />
          </div>
        </div>
      </div>

      {showMobileBack && prevItem?.onClick && (
        <div className={`lg:hidden sticky ${stickyTopClass} z-20 w-full bg-white/85 backdrop-blur-md border-b border-slate-200/60`}>
          <div className={`${frameClass} py-2 flex items-center justify-between gap-2`}>
            <button
              type="button"
              onClick={prevItem.onClick}
              className="inline-flex items-center gap-1 text-sm font-extrabold text-slate-700 hover:text-sky-600 active:scale-95 transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{breadcrumbs.length === 2 ? "返回首页" : prevItem.label}</span>
            </button>
            {currentItem && (
              <span className="text-xs font-bold text-slate-400 truncate max-w-[55%]">
                {currentItem.label}
              </span>
            )}
          </div>
        </div>
      )}
    </>
  );

  if (!sidebar) {
    return (
      <div
        className={`flex-1 w-full ${className}`}
        data-immersive={alignBreadcrumbWithContent ? "true" : undefined}
      >
        {breadcrumbBar}
        {children}
      </div>
    );
  }

  return (
    <div className={`flex-1 w-full ${className}`}>
      {breadcrumbBar}
      <div
        className={`${frameClass} ${activeColsClass} pt-2.5 lg:pt-3 ${
          mobileSplitSidebar
            ? "h-[calc(100dvh-10rem)] overflow-hidden pb-0 lg:h-auto lg:overflow-visible lg:pb-6"
            : "pb-6"
        }`}
      >
        {sidebar}
        <div
          className={`min-w-0 col-start-auto lg:col-start-2 ${
            mobileSplitSidebar
              ? "h-full overflow-y-auto pb-6 lg:h-auto lg:overflow-visible lg:pb-0"
              : ""
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
