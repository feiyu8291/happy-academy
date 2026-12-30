interface Props {
  variant: "correct" | "fixed" | "wrong";
  text: string;
  hint?: string;
}

const VARIANT_STYLES = {
  correct: {
    pill: "bg-emerald-500 text-white border-emerald-400",
    tail: "bg-emerald-500 border-emerald-400",
    hint: "text-emerald-100",
    anim: "animate-feedback-pop",
  },
  fixed: {
    pill: "bg-amber-400 text-slate-900 border-amber-300",
    tail: "bg-amber-400 border-amber-300",
    hint: "text-amber-900/80",
    anim: "animate-feedback-pop",
  },
  wrong: {
    pill: "bg-orange-400 text-white border-orange-300",
    tail: "bg-orange-400 border-orange-300",
    hint: "text-orange-100",
    anim: "animate-feedback-nudge",
  },
} as const;

/**
 * Floating zero-jitter feedback speech bubble anchored to `.quiz-canvas`
 * (top-center edge on mobile, top-right on desktop).
 */
export function FeedbackBubble({ variant, text, hint }: Props) {
  const s = VARIANT_STYLES[variant];
  return (
    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 sm:top-3 sm:right-4 sm:left-auto sm:translate-x-0 z-20 pointer-events-none">
      <div
        className={`relative px-3.5 py-1 sm:py-1.5 rounded-full font-extrabold text-xs sm:text-sm flex items-center gap-1.5 border shadow-md ring-2 ring-white whitespace-nowrap ${s.pill} ${s.anim}`}
      >
        <span>{text}</span>
        {hint && <span className={`text-[11px] font-bold ${s.hint}`}>({hint})</span>}
        <span
          aria-hidden="true"
          className={`sm:hidden absolute -bottom-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 border-r border-b ${s.tail}`}
        />
      </div>
    </div>
  );
}
