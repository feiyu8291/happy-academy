import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser, Grid3X3, PenTool, RotateCcw, Trash2, X } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  resetKey?: string;
  promptSummary?: string;
}

type ToolMode = "blue" | "red" | "erase";

interface StrokePoint {
  x: number;
  y: number;
}

interface Stroke {
  color: string;
  width: number;
  erase: boolean;
  points: StrokePoint[];
}

export function MathScratchpad({ open, onClose, resetKey, promptSummary }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const [tool, setTool] = useState<ToolMode>("blue");
  const [showGrid, setShowGrid] = useState(true);
  const [hasInk, setHasInk] = useState(false);

  const drawStroke = (ctx: CanvasRenderingContext2D, stroke: Stroke, w: number, h: number) => {
    if (stroke.points.length === 0) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = stroke.width;
    if (stroke.erase) {
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = "rgba(0,0,0,1)";
      ctx.fillStyle = "rgba(0,0,0,1)";
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = stroke.color;
      ctx.fillStyle = stroke.color;
    }

    if (stroke.points.length === 1) {
      const p = stroke.points[0];
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, stroke.width / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x * w, stroke.points[0].y * h);
    for (let i = 1; i < stroke.points.length; i += 1) {
      const prev = stroke.points[i - 1];
      const cur = stroke.points[i];
      const midX = ((prev.x + cur.x) / 2) * w;
      const midY = ((prev.y + cur.y) / 2) * h;
      ctx.quadraticCurveTo(prev.x * w, prev.y * h, midX, midY);
    }
    const last = stroke.points[stroke.points.length - 1];
    ctx.lineTo(last.x * w, last.y * h);
    ctx.stroke();
    ctx.restore();
  };

  const redrawAll = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, rect.width, rect.height);
    for (const st of strokesRef.current) {
      drawStroke(ctx, st, rect.width, rect.height);
    }
    if (activeStrokeRef.current) {
      drawStroke(ctx, activeStrokeRef.current, rect.width, rect.height);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      redrawAll();
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [open, redrawAll]);

  useEffect(() => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setHasInk(false);
    redrawAll();
  }, [resetKey, redrawAll]);

  if (!open) return null;

  const getNormPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height)));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormPoint(e);
    const stroke: Stroke = {
      color: tool === "red" ? "#e11d48" : "#1e3a8a",
      width: tool === "erase" ? 18 : 3,
      erase: tool === "erase",
      points: [pt],
    };
    activeStrokeRef.current = stroke;
    setHasInk(true);
    redrawAll();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    e.preventDefault();
    activeStrokeRef.current.points.push(getNormPoint(e));
    redrawAll();
  };

  const finishStroke = () => {
    if (!activeStrokeRef.current) return;
    strokesRef.current.push(activeStrokeRef.current);
    activeStrokeRef.current = null;
    setHasInk(strokesRef.current.length > 0);
    redrawAll();
  };

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current.pop();
    setHasInk(strokesRef.current.length > 0);
    redrawAll();
  };

  const handleClear = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setHasInk(false);
    redrawAll();
  };

  return (
    <>
      {/* Mobile / Portrait backdrop */}
      <div
        className="lg:hidden fixed inset-0 bg-slate-900/30 backdrop-blur-[1px] z-40"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl lg:rounded-3xl lg:static lg:z-auto w-full lg:w-[360px] xl:w-[400px] lg:shrink-0 bg-white border-2 border-indigo-100 shadow-2xl lg:shadow-lg flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-indigo-50/80 border-b border-indigo-100">
          <div className="flex items-center gap-2 min-w-0">
            <PenTool className="w-4 h-4 text-indigo-600 shrink-0" />
            <span className="text-xs sm:text-sm font-extrabold text-slate-800 shrink-0">草稿纸</span>
            {promptSummary && (
              <span className="text-[11px] font-bold text-indigo-700 bg-white/90 border border-indigo-100 px-2 py-0.5 rounded-full truncate">
                {promptSummary}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭草稿纸"
            className="w-7 h-7 rounded-full bg-white hover:bg-slate-100 text-slate-500 flex items-center justify-center shrink-0 border border-slate-200/80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Minimal Toolbar */}
        <div className="flex items-center justify-between gap-1.5 px-3 py-2 bg-slate-50/80 border-b border-slate-100">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTool("blue")}
              title="蓝笔演算"
              className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-extrabold transition-all ${
                tool === "blue"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-blue-800 border border-white/60" />
              蓝笔
            </button>
            <button
              type="button"
              onClick={() => setTool("red")}
              title="红笔标进位"
              className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-extrabold transition-all ${
                tool === "red"
                  ? "bg-rose-600 text-white shadow-xs"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 border border-white/60" />
              进位
            </button>
            <button
              type="button"
              onClick={() => setTool("erase")}
              title="橡皮擦"
              className={`flex items-center gap-1 px-2 py-1 rounded-xl text-xs font-extrabold transition-all ${
                tool === "erase"
                  ? "bg-amber-500 text-white shadow-xs"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowGrid((g) => !g)}
              title={showGrid ? "切换空白底纹" : "显示竖式方格"}
              className={`flex items-center gap-1 px-2 py-1 rounded-xl text-xs font-bold border transition-all ${
                showGrid
                  ? "bg-sky-50 text-sky-700 border-sky-200"
                  : "bg-white text-slate-500 border-slate-200"
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">方格</span>
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={!hasInk}
              title="撤销一笔"
              className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={!hasInk}
              title="清空草稿"
              className="p-1.5 rounded-xl bg-white border border-slate-200 text-rose-600 hover:bg-rose-50 disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Drawing Canvas */}
        <div
          className="relative w-full h-[260px] sm:h-[310px] lg:h-[420px] bg-amber-50/25 select-none"
          style={
            showGrid
              ? {
                  backgroundImage:
                    "linear-gradient(to right, rgba(99,102,241,0.10) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,0.10) 1px, transparent 1px)",
                  backgroundSize: "24px 24px",
                }
              : undefined
          }
        >
          {!hasInk && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="text-xs sm:text-sm font-bold text-slate-300">
                在这里手写列竖式、打草稿…
              </span>
            </div>
          )}
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            style={{ touchAction: "none" }}
            className="w-full h-full block cursor-crosshair"
          />
        </div>
      </aside>
    </>
  );
}
