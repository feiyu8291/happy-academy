import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { subscribeSpeechLoading } from "../utils/audio";

export function SpeechLoadingPill() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let delayTimer: number | null = null;
    const unsubscribe = subscribeSpeechLoading((loading) => {
      if (delayTimer !== null) {
        window.clearTimeout(delayTimer);
        delayTimer = null;
      }
      if (loading) {
        delayTimer = window.setTimeout(() => setVisible(true), 120);
      } else {
        setVisible(false);
      }
    });
    return () => {
      if (delayTimer !== null) window.clearTimeout(delayTimer);
      unsubscribe();
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-16 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center gap-2.5 px-4 py-2 rounded-full bg-indigo-600/95 text-white shadow-lg border border-white/20 backdrop-blur-xs animate-skill-step-fade"
    >
      <Volume2 className="w-4 h-4 shrink-0 animate-pulse" />
      <span className="text-xs sm:text-sm font-extrabold tracking-wide whitespace-nowrap">
        准备播放中...
      </span>
      <span className="flex items-end gap-0.5 h-3.5" aria-hidden="true">
        <span className="w-1 bg-white/90 rounded-full animate-bounce h-2" style={{ animationDelay: "0ms" }} />
        <span className="w-1 bg-white/90 rounded-full animate-bounce h-3.5" style={{ animationDelay: "120ms" }} />
        <span className="w-1 bg-white/90 rounded-full animate-bounce h-2.5" style={{ animationDelay: "240ms" }} />
      </span>
    </div>
  );
}
