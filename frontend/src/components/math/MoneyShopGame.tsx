import { useEffect, useRef, useState } from "react";
import { RotateCcw, Send } from "lucide-react";
import type { MathQuestion } from "../../types";
import { playFeedbackTone } from "../../utils/audio";

interface Props {
  question: MathQuestion;
  feedback: "correct" | "wrong" | null;
  onAnswer: (chosen: number | string) => void;
}

interface DenomSpec {
  cents: number;
  file: string;
  numeral: string;
  zhUnit: string;
  kind: "bill" | "coin";
  primary: string;
  secondary: string;
  accent: string;
  border: string;
  text: string;
}

const BANKNOTE_100: DenomSpec = {
  cents: 10000,
  file: "100.png",
  numeral: "100",
  zhUnit: "壹佰圆",
  kind: "bill",
  primary: "#fdf2f2",
  secondary: "#f9c6cc",
  accent: "#be123c",
  border: "#e11d48",
  text: "#881337",
};

const MONEY_DENOMS: DenomSpec[] = [
  {
    cents: 5000,
    file: "50.png",
    numeral: "50",
    zhUnit: "伍拾圆",
    kind: "bill",
    primary: "#ecfdf5",
    secondary: "#a7f3d0",
    accent: "#047857",
    border: "#10b981",
    text: "#064e3b",
  },
  {
    cents: 2000,
    file: "20.png",
    numeral: "20",
    zhUnit: "贰拾圆",
    kind: "bill",
    primary: "#fffbeb",
    secondary: "#fde68a",
    accent: "#b45309",
    border: "#d97706",
    text: "#78350f",
  },
  {
    cents: 1000,
    file: "10.png",
    numeral: "10",
    zhUnit: "拾圆",
    kind: "bill",
    primary: "#eff6ff",
    secondary: "#bfdbfe",
    accent: "#1d4ed8",
    border: "#3b82f6",
    text: "#1e3a8a",
  },
  {
    cents: 500,
    file: "5.png",
    numeral: "5",
    zhUnit: "伍圆",
    kind: "bill",
    primary: "#faf5ff",
    secondary: "#e9d5ff",
    accent: "#7e22ce",
    border: "#a855f7",
    text: "#581c87",
  },
  {
    cents: 100,
    file: "1.png",
    numeral: "1",
    zhUnit: "壹圆",
    kind: "bill",
    primary: "#f0fdf4",
    secondary: "#bbf7d0",
    accent: "#15803d",
    border: "#22c55e",
    text: "#14532d",
  },
  {
    cents: 50,
    file: "0.5.png",
    numeral: "5",
    zhUnit: "角",
    kind: "coin",
    primary: "#fefce8",
    secondary: "#fde047",
    accent: "#ca8a04",
    border: "#eab308",
    text: "#713f12",
  },
];

const DENOM_BY_CENTS = new Map<number, DenomSpec>([
  [10000, BANKNOTE_100],
  ...MONEY_DENOMS.map((d): [number, DenomSpec] => [d.cents, d]),
]);

function CurrencyToken({
  denom,
  size = "md",
}: {
  denom: DenomSpec;
  size?: "sm" | "md" | "lg";
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (denom.kind === "coin") {
    const dim =
      size === "sm"
        ? "w-11 h-11"
        : size === "lg"
          ? "w-16 h-16"
          : "w-12 h-12 sm:w-14 sm:h-14";
    if (!imgFailed) {
      return (
        <div className={`relative ${dim} rounded-full overflow-hidden drop-shadow-xs select-none bg-amber-50/70 ring-1 ring-amber-300/70 p-0.5`}>
          <img
            src={`/media/rmb/${denom.file}`}
            alt={`${denom.numeral}${denom.zhUnit}`}
            draggable={false}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain rounded-full"
          />
        </div>
      );
    }
    return (
      <svg viewBox="0 0 64 64" className={`${dim} drop-shadow-xs select-none`}>
        <defs>
          <radialGradient id={`coin-grad-${denom.cents}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={denom.primary} />
            <stop offset="65%" stopColor={denom.secondary} />
            <stop offset="100%" stopColor={denom.border} />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="29" fill={`url(#coin-grad-${denom.cents})`} stroke={denom.accent} strokeWidth="2" />
        <circle
          cx="32"
          cy="32"
          r="24.5"
          fill="none"
          stroke={denom.accent}
          strokeWidth="1"
          strokeDasharray="2 2"
          opacity="0.55"
        />
        <text
          x="32"
          y="33"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="20"
          fontWeight="900"
          fill={denom.text}
        >
          {denom.numeral}
          <tspan fontSize="10" fontWeight="800" dx="1">
            {denom.zhUnit}
          </tspan>
        </text>
        <text
          x="32"
          y="50"
          textAnchor="middle"
          fontSize="5.5"
          fontWeight="800"
          fill={denom.text}
          opacity="0.55"
        >
          教学专用
        </text>
      </svg>
    );
  }

  const dims =
    size === "sm"
      ? "w-[74px] h-[37px] sm:w-[82px] sm:h-[41px]"
      : size === "lg"
        ? "w-[110px] h-[55px] sm:w-[124px] sm:h-[62px]"
        : "w-[90px] h-[45px] sm:w-[96px] sm:h-[48px] lg:w-[106px] lg:h-[53px]";

  if (!imgFailed) {
    return (
      <div className={`relative ${dims} rounded-lg overflow-hidden drop-shadow-xs border border-slate-300/70 select-none bg-white`}>
        <img
          src={`/media/rmb/${denom.file}`}
          alt={`¥${denom.numeral}`}
          draggable={false}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <svg viewBox="0 0 200 100" className={`${dims} drop-shadow-xs select-none rounded-lg`}>
      <defs>
        <linearGradient id={`bill-grad-${denom.cents}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={denom.primary} />
          <stop offset="55%" stopColor={denom.secondary} stopOpacity="0.65" />
          <stop offset="100%" stopColor={denom.secondary} />
        </linearGradient>
      </defs>

      {/* Outer paper */}
      <rect x="1.5" y="1.5" width="197" height="97" rx="8" fill={`url(#bill-grad-${denom.cents})`} stroke={denom.border} strokeWidth="2.5" />
      {/* Inner ornate frame */}
      <rect x="7" y="7" width="186" height="86" rx="5" fill="none" stroke={denom.accent} strokeWidth="1" opacity="0.45" />

      {/* Guilloche wave lines */}
      <path
        d="M 10 72 Q 55 58 100 72 T 190 72"
        fill="none"
        stroke={denom.accent}
        strokeWidth="1"
        opacity="0.2"
      />
      <path
        d="M 10 80 Q 55 66 100 80 T 190 80"
        fill="none"
        stroke={denom.accent}
        strokeWidth="1"
        opacity="0.16"
      />

      {/* Left rosette floral watermark */}
      <g transform="translate(52, 52)" opacity="0.2">
        <circle cx="0" cy="0" r="22" fill="none" stroke={denom.accent} strokeWidth="1.5" />
        <circle cx="0" cy="0" r="14" fill="none" stroke={denom.accent} strokeWidth="1.2" strokeDasharray="3 2" />
        <circle cx="0" cy="0" r="5" fill={denom.accent} />
      </g>

      {/* Vertical metallic security thread */}
      <line
        x1="126"
        y1="8"
        x2="126"
        y2="92"
        stroke={denom.accent}
        strokeWidth="2.2"
        strokeDasharray="6 3"
        opacity="0.35"
      />

      {/* Top-left header */}
      <text x="14" y="23" fontSize="9.5" fontWeight="900" fill={denom.text} letterSpacing="0.8">
        教学专用币
      </text>

      {/* Top-right denomination */}
      <text x="184" y="26" textAnchor="end" fontSize="19" fontWeight="900" fill={denom.text}>
        {denom.numeral}
      </text>

      {/* Bottom-left large numeral */}
      <text x="14" y="84" fontSize="30" fontWeight="900" fill={denom.accent}>
        {denom.numeral}
      </text>

      {/* Bottom-right Chinese unit + seal */}
      <text x="184" y="83" textAnchor="end" fontSize="13" fontWeight="900" fill={denom.text}>
        {denom.zhUnit}
      </text>
      <circle cx="152" cy="56" r="11" fill={denom.accent} opacity="0.16" />
      <text x="152" y="59" textAnchor="middle" fontSize="8" fontWeight="900" fill={denom.accent} opacity="0.7">
        ¥{denom.numeral}
      </text>

      {/* Diagonal teaching watermark */}
      <g transform="translate(100, 52) rotate(-18)">
        <rect x="-46" y="-10" width="92" height="19" rx="4" fill="#ffffff" opacity="0.45" />
        <text
          x="0"
          y="3"
          textAnchor="middle"
          fontSize="10"
          fontWeight="900"
          fill={denom.text}
          opacity="0.58"
          letterSpacing="1"
        >
          教学专用 · 仅供学习
        </text>
      </g>
    </svg>
  );
}

interface FlyingItem {
  id: number;
  cents: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
}

export function MoneyShopGame({ question, feedback, onAnswer }: Props) {
  const shop = question.shop!;
  const isChangeMode = Boolean(shop.paid);
  const [tray, setTray] = useState<number[]>([]);
  const [flying, setFlying] = useState<FlyingItem[]>([]);
  const [dragState, setDragState] = useState<{
    cents: number;
    startX: number;
    startY: number;
    x: number;
    y: number;
    moved: boolean;
    el: HTMLButtonElement | null;
  } | null>(null);
  const trayRef = useRef<HTMLDivElement | null>(null);
  const flyIdRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setTray([]);
    setFlying([]);
    setDragState(null);
  }, [question]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const flyIntoTray = (cents: number, btnEl: HTMLButtonElement | null) => {
    const trayEl = trayRef.current;
    if (!btnEl || !trayEl) {
      setTray((t) => [...t, cents]);
      playFeedbackTone(true);
      return;
    }
    const sRect = btnEl.getBoundingClientRect();
    const tRect = trayEl.getBoundingClientRect();
    const startX = sRect.left + sRect.width / 2;
    const startY = sRect.top + sRect.height / 2;
    const targetX = tRect.left + Math.min(tRect.width * 0.6, 80 + (tray.length % 5) * 48);
    const targetY = tRect.top + tRect.height / 2;
    const id = ++flyIdRef.current;

    setFlying((prev) => [
      ...prev,
      { id, cents, startX, startY, dx: targetX - startX, dy: targetY - startY },
    ]);
    playFeedbackTone(true);

    const tid = window.setTimeout(() => {
      setFlying((prev) => prev.filter((f) => f.id !== id));
      setTray((t) => [...t, cents]);
    }, 310);
    timersRef.current.push(tid);
  };

  useEffect(() => {
    if (!dragState) return;
    const onMove = (e: PointerEvent) => {
      setDragState((prev) => {
        if (!prev) return null;
        const dx = e.clientX - prev.startX;
        const dy = e.clientY - prev.startY;
        const moved = prev.moved || Math.hypot(dx, dy) > 6;
        return { ...prev, x: e.clientX, y: e.clientY, moved };
      });
    };
    const onUp = (e: PointerEvent) => {
      setDragState((prev) => {
        if (!prev) return null;
        if (!prev.moved) {
          flyIntoTray(prev.cents, prev.el);
        } else if (trayRef.current) {
          const r = trayRef.current.getBoundingClientRect();
          const pad = 20;
          if (
            e.clientX >= r.left - pad &&
            e.clientX <= r.right + pad &&
            e.clientY >= r.top - pad &&
            e.clientY <= r.bottom + pad
          ) {
            setTray((t) => [...t, prev.cents]);
            playFeedbackTone(true);
          }
        }
        return null;
      });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [dragState !== null]);

  const handleSubmit = () => {
    if (feedback === "correct" || tray.length === 0) return;
    const totalCents = tray.reduce((s, c) => s + c, 0);
    const totalYuan = totalCents % 100 === 0 ? totalCents / 100 : Number((totalCents / 100).toFixed(1));
    onAnswer(totalYuan);
  };

  const paidDenom = shop.paid ? DENOM_BY_CENTS.get(shop.paid * 100) || BANKNOTE_100 : null;
  const activeDragDenom = dragState ? DENOM_BY_CENTS.get(dragState.cents) : undefined;

  return (
    <div className="w-full max-w-4xl flex flex-col gap-2.5 sm:gap-3">
      {/* Flying Currency Animations */}
      {flying.map((f) => {
        const d = DENOM_BY_CENTS.get(f.cents);
        if (!d) return null;
        return (
          <div
            key={f.id}
            style={
              {
                left: `${f.startX}px`,
                top: `${f.startY}px`,
                "--dx": `${f.dx}px`,
                "--dy": `${f.dy}px`,
              } as React.CSSProperties
            }
            className="fixed z-50 pointer-events-none animate-skill-chip-fly"
          >
            <CurrencyToken denom={d} size="sm" />
          </div>
        );
      })}

      {/* Floating Dragged Bill / Coin */}
      {dragState?.moved && activeDragDenom && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 scale-110 drop-shadow-xl"
          style={{ left: dragState.x, top: dragState.y }}
        >
          <CurrencyToken denom={activeDragDenom} />
        </div>
      )}

      {/* Top Row: Left Receipt Card | Right Cashier Tray */}
      <div className="w-full grid grid-cols-1 md:grid-cols-2 items-stretch gap-2.5 sm:gap-3">
      <div className="w-full flex flex-col justify-center gap-2.5 bg-amber-50/85 border-2 border-amber-200/90 rounded-2xl px-3.5 py-3">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 min-w-0">
          {shop.items && shop.items.length > 0 ? (
            shop.items.map((it, idx) => (
              <div
                key={`${it.name}-${idx}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/95 border border-amber-200/80 shadow-2xs"
              >
                <span className="text-xl leading-none">{it.emoji}</span>
                <span className="text-xs font-extrabold text-slate-700">{it.name}</span>
                <span className="text-[11px] font-black text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded-md">
                  ×{it.qty}
                </span>
                {typeof it.price === "number" && (
                  <span className="text-[11px] font-bold text-slate-400">¥{it.price}</span>
                )}
              </div>
            ))
          ) : (
            <>
              <div className="text-3xl shrink-0 leading-none">{shop.item_emoji}</div>
              {isChangeMode && typeof shop.price === "number" ? (
                <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-amber-200/80 text-amber-950 shrink-0">
                  ¥{shop.price}
                </span>
              ) : !isChangeMode ? (
                <span className="text-xs font-extrabold text-slate-700 truncate max-w-[180px]">
                  {shop.item_name}
                </span>
              ) : null}
            </>
          )}
        </div>

        {isChangeMode && paidDenom && (
          <div className="w-full flex items-center justify-between gap-2 pt-2.5 border-t border-dashed border-amber-300/70">
            <span className="text-xs font-extrabold text-amber-900/80 bg-white/85 px-2.5 py-1 rounded-full border border-amber-200/80">
              顾客实付
            </span>
            <div className="-rotate-1 transition-transform hover:rotate-0">
              <CurrencyToken denom={paidDenom} size="md" />
            </div>
          </div>
        )}
      </div>

      {/* Right: Cashier Tray */}
      <div
        ref={trayRef}
        className={`w-full min-h-[96px] md:min-h-[132px] rounded-2xl border-2 border-dashed p-2.5 sm:p-3 transition-colors flex flex-col justify-between gap-1.5 sm:gap-2 ${
          dragState?.moved
            ? "bg-sky-50/90 border-sky-400"
            : feedback === "correct"
              ? "bg-emerald-50/80 border-emerald-400"
              : "bg-slate-50/85 border-slate-300"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-slate-600">
            {isChangeMode ? "找零盘" : "付款盘"}
          </span>
          {tray.length > 0 && (
            <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-sky-100 text-sky-700">
              {tray.length} 张/枚
            </span>
          )}
        </div>

        {tray.length === 0 ? (
          <div className="py-1 sm:py-2 flex items-center justify-center">
            <div className="w-16 h-8 sm:w-20 sm:h-10 rounded-lg border-2 border-dashed border-slate-200 flex items-center justify-center text-slate-300 text-xs font-bold">
              ¥
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 py-0.5">
            {tray.map((cents, idx) => {
              const denom = DENOM_BY_CENTS.get(cents);
              if (!denom) return null;
              return (
                <button
                  key={`${cents}-${idx}`}
                  type="button"
                  disabled={feedback === "correct"}
                  onClick={() => setTray((prev) => prev.filter((_, i) => i !== idx))}
                  className="animate-skill-step-fade transition-transform hover:scale-105 active:scale-90"
                >
                  <CurrencyToken denom={denom} size="sm" />
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1.5 border-t border-slate-200/70">
          <button
            type="button"
            disabled={tray.length === 0 || feedback === "correct"}
            onClick={() => setTray([])}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            清空
          </button>
          <button
            type="button"
            disabled={tray.length === 0 || feedback === "correct"}
            onClick={handleSubmit}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs sm:text-sm font-extrabold shadow-xs active:scale-95 disabled:opacity-40"
          >
            <Send className="w-3.5 h-3.5" />
            {isChangeMode ? "递交找零" : "递交付款"}
          </button>
        </div>
      </div>
      </div>

      {/* Bottom Row: Full-width Single-row Currency Wallet on sm+ (3x2 on mobile) */}
      <div className="w-full bg-white rounded-2xl border border-slate-200/90 px-2.5 sm:px-3 py-2 sm:py-2.5">
        <div className="grid grid-cols-3 sm:flex sm:flex-nowrap items-center justify-items-center sm:justify-center gap-2 sm:gap-2.5">
          {MONEY_DENOMS.map((denom) => (
            <button
              key={denom.cents}
              type="button"
              disabled={feedback === "correct"}
              onPointerDown={(e) => {
                if (feedback === "correct") return;
                e.preventDefault();
                setDragState({
                  cents: denom.cents,
                  startX: e.clientX,
                  startY: e.clientY,
                  x: e.clientX,
                  y: e.clientY,
                  moved: false,
                  el: e.currentTarget,
                });
              }}
              style={{ touchAction: "none" }}
              className="transition-transform hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 cursor-grab active:cursor-grabbing"
            >
              <CurrencyToken denom={denom} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
