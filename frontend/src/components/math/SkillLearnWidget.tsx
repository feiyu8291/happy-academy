import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { AlertTriangle, ChevronLeft, Lightbulb, Play, RotateCcw } from "lucide-react";
import type { MathSkillItem } from "../../data/mathSkills";
import {
  SKILL_INTERACTIVE_SPECS,
  type AreaGridSpec,
  type DemoToken,
  type FormulaDemoStep,
} from "../../data/skillInteractiveSpecs";

interface Props {
  skill: MathSkillItem;
  onBackToDirectory: () => void;
  onStartPractice: () => void;
  onSpeakStep?: (text: string) => void;
}

function tokenClass(role?: DemoToken["role"]): string {
  switch (role) {
    case "highlight":
      return "px-2.5 py-1 rounded-xl bg-amber-100 text-amber-950 font-black ring-2 ring-amber-300 shadow-xs transition-all duration-300";
    case "fly":
      return "px-2.5 py-1 rounded-xl bg-indigo-500 text-white font-black shadow-sm transition-all duration-300 scale-105";
    case "result":
      return "px-3 py-1 rounded-xl bg-emerald-500 text-white font-black text-xl sm:text-2xl shadow-md scale-110 transition-all duration-300";
    case "operator":
      return "text-slate-500 font-black px-0.5";
    default:
      return "text-slate-800 font-extrabold";
  }
}

function pillClass(role?: DemoToken["role"]): string {
  switch (role) {
    case "highlight":
      return "bg-amber-400 text-amber-950";
    case "result":
      return "bg-emerald-500 text-white";
    default:
      return "bg-indigo-500 text-white";
  }
}

interface MorphPill {
  key: string;
  text: string;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  delayMs: number;
  pillCls: string;
}

interface TokenSnap {
  x: number;
  y: number;
  text: string;
}

function FormulaMorphDemo({
  steps,
  demoStep,
  onSelectStep,
}: {
  steps: FormulaDemoStep[];
  demoStep: number;
  onSelectStep: (idx: number) => void;
}) {
  const tokenElsRef = useRef<Record<string, HTMLSpanElement | null>>({});
  const savedSnapsRef = useRef<Record<string, TokenSnap>>({});
  const prevStepSnapsRef = useRef<TokenSnap[]>([]);
  const prevAllSnapsRef = useRef<TokenSnap[]>([]);
  const prevStepRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const [morphPills, setMorphPills] = useState<MorphPill[]>([]);
  const [hiddenTargets, setHiddenTargets] = useState<Record<string, boolean>>({});
  const [ghostStep, setGhostStep] = useState<{ key: number; tokens: DemoToken[] } | null>(null);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    clearTimers();
    const curStepObj = steps[demoStep];
    if (!curStepObj) return;

    const rafId = window.requestAnimationFrame(() => {
      const isForward = demoStep > 0 && demoStep > prevStepRef.current;

      if (demoStep === 0) {
        savedSnapsRef.current = {};
        prevStepSnapsRef.current = [];
        prevAllSnapsRef.current = [];
        setGhostStep(null);
      }

      if (isForward) {
        const prevObj = steps[prevStepRef.current];
        if (prevObj) {
          setGhostStep({ key: demoStep, tokens: prevObj.tokens });
          const ghostTid = window.setTimeout(() => {
            setGhostStep(null);
          }, 400);
          timersRef.current.push(ghostTid);
        } else {
          setGhostStep(null);
        }

        const pills: MorphPill[] = [];
        const hidden: Record<string, boolean> = {};
        const revealSchedule: { dstKey: string; atMs: number }[] = [];
        const usedPrevFlip = new Set<number>();
        let groupIdx = 0;

        curStepObj.tokens.forEach((tok, tIdx) => {
          const dstKey = tok.id || `cur-idx-${tIdx}`;
          const dstEl = tokenElsRef.current[dstKey];
          if (!dstEl) return;
          const dstRect = dstEl.getBoundingClientRect();
          const dstX = dstRect.left + dstRect.width / 2;
          const dstY = dstRect.top + dstRect.height / 2;

          if (tok.fromIds && tok.fromIds.length > 0) {
            const delayMs = groupIdx * 550;
            let added = false;
            tok.fromIds.forEach((srcId, sIdx) => {
              const snap = savedSnapsRef.current[srcId];
              if (!snap) return;
              pills.push({
                key: `${demoStep}-${dstKey}-${srcId}-${sIdx}`,
                text: snap.text || tok.text,
                startX: snap.x,
                startY: snap.y,
                dx: dstX - snap.x,
                dy: dstY - snap.y,
                delayMs,
                pillCls: pillClass(tok.role),
              });
              added = true;
            });
            if (added) {
              hidden[dstKey] = true;
              revealSchedule.push({ dstKey, atMs: delayMs + 700 });
              groupIdx += 1;
            }
          } else if (tok.role === "fly" || tok.role === "highlight") {
            const clean = tok.text.trim();
            if (clean.length > 0 && clean.length <= 12) {
              const snapIdx = prevStepSnapsRef.current.findIndex(
                (s, idx) => s.text === clean && !usedPrevFlip.has(idx)
              );
              const snap = snapIdx >= 0 ? prevStepSnapsRef.current[snapIdx] : undefined;
              if (snap) {
                // If token text & role persist in-place, glide smoothly via FLIP instead of detaching as a pill
                usedPrevFlip.add(snapIdx);
                const dx = snap.x - dstX;
                const dy = snap.y - dstY;
                if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
                  dstEl.animate(
                    [
                      { transform: `translate3d(${dx}px, ${dy}px, 0)` },
                      { transform: "translate3d(0, 0, 0)" },
                    ],
                    { duration: 550, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
                  );
                }
              }
            }
          } else {
            // Surviving normal/operator tokens glide smoothly to their new centered position
            const clean = tok.text.trim();
            const snapIdx = prevAllSnapsRef.current.findIndex(
              (s, idx) => s.text === clean && !usedPrevFlip.has(idx)
            );
            if (snapIdx >= 0) {
              usedPrevFlip.add(snapIdx);
              const snap = prevAllSnapsRef.current[snapIdx];
              const dx = snap.x - dstX;
              const dy = snap.y - dstY;
              if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
                dstEl.animate(
                  [
                    { transform: `translate3d(${dx}px, ${dy}px, 0)` },
                    { transform: "translate3d(0, 0, 0)" },
                  ],
                  { duration: 550, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
                );
              }
            }
          }
        });

        if (pills.length > 0) {
          setMorphPills(pills);
          setHiddenTargets(hidden);
          let maxAt = 0;
          revealSchedule.forEach(({ dstKey, atMs }) => {
            if (atMs > maxAt) maxAt = atMs;
            const tid = window.setTimeout(() => {
              setHiddenTargets((prev) => {
                const next = { ...prev };
                delete next[dstKey];
                return next;
              });
            }, atMs);
            timersRef.current.push(tid);
          });
          const endTid = window.setTimeout(() => {
            setMorphPills([]);
            setHiddenTargets({});
          }, maxAt + 300);
          timersRef.current.push(endTid);
        } else {
          setMorphPills([]);
          setHiddenTargets({});
        }
      } else {
        setMorphPills([]);
        setHiddenTargets({});
        setGhostStep(null);
      }

      prevStepRef.current = demoStep;

      // Snapshot current step's token coordinates for the next morph step
      const curSnaps: TokenSnap[] = [];
      const curAllSnaps: TokenSnap[] = [];
      curStepObj.tokens.forEach((tok, tIdx) => {
        const key = tok.id || `cur-idx-${tIdx}`;
        const el = tokenElsRef.current[key];
        if (!el) return;
        const r = el.getBoundingClientRect();
        const snap: TokenSnap = {
          x: r.left + r.width / 2,
          y: r.top + r.height / 2,
          text: tok.text.trim(),
        };
        if (tok.id) {
          savedSnapsRef.current[tok.id] = snap;
        }
        curAllSnaps.push(snap);
        if (tok.role !== "operator") {
          curSnaps.push(snap);
        }
      });
      prevStepSnapsRef.current = curSnaps;
      prevAllSnapsRef.current = curAllSnaps;
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      clearTimers();
    };
  }, [demoStep, steps]);

  const curStepObj = steps[demoStep];
  if (!curStepObj) return null;

  return (
    <div className="relative">
      {morphPills.map((pill) => (
        <div
          key={pill.key}
          style={
            {
              left: `${pill.startX}px`,
              top: `${pill.startY}px`,
              "--dx": `${pill.dx}px`,
              "--dy": `${pill.dy}px`,
              animationDelay: `${pill.delayMs}ms`,
            } as CSSProperties
          }
          className={`fixed z-50 pointer-events-none px-3 py-1 rounded-xl ${pill.pillCls} font-black text-lg sm:text-xl shadow-lg animate-skill-chip-fly-morph`}
        >
          {pill.text}
        </div>
      ))}

      {/* Single In-Place Morphing Equation Stage */}
      <div className="bg-white/95 rounded-2xl border border-indigo-100 px-3 py-4 sm:px-5 sm:py-5 space-y-3 text-center">
        <div
          key={`cap-${demoStep}`}
          className="text-xs sm:text-sm font-extrabold text-indigo-700 bg-indigo-50/80 inline-block px-3 py-1 rounded-full animate-skill-step-fade"
        >
          {curStepObj.caption}
        </div>

        <div className="relative min-h-[64px] flex flex-wrap items-center justify-center gap-2 text-2xl sm:text-3xl py-2">
          {ghostStep && (
            <div
              key={`ghost-${ghostStep.key}`}
              aria-hidden="true"
              className="absolute inset-0 flex flex-wrap items-center justify-center gap-2 py-2 pointer-events-none animate-skill-ghost-out"
            >
              {ghostStep.tokens.map((gtok, gIdx) => (
                <span key={`gt-${gIdx}`} className={tokenClass(gtok.role)}>
                  {gtok.text}
                </span>
              ))}
            </div>
          )}
          {curStepObj.tokens.map((tok, tIdx) => {
            const tokKey = tok.id || `cur-idx-${tIdx}`;
            const isHidden = Boolean(hiddenTargets[tokKey]);
            const prevTokens = demoStep > 0 ? steps[demoStep - 1]?.tokens : undefined;
            const isNewOp =
              tok.role === "operator" &&
              demoStep > 0 &&
              Boolean(prevTokens && !prevTokens.some((p) => p.text.trim() === tok.text.trim()));
            return (
              <span
                key={`${demoStep}-${tIdx}`}
                ref={(el) => {
                  tokenElsRef.current[tokKey] = el;
                }}
                style={isNewOp ? { animationDelay: "280ms" } : undefined}
                className={`transition-all duration-400 ease-out ${
                  isHidden ? "opacity-0 scale-95" : "opacity-100 scale-100"
                } ${isNewOp ? "animate-skill-step-fade" : ""} ${tokenClass(tok.role)}`}
              >
                {tok.text}
              </span>
            );
          })}
        </div>

        {/* Clickable Step Progress Dots */}
        <div className="flex items-center justify-center gap-1.5 pt-1">
          {steps.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onSelectStep(i)}
              aria-label={`跳到第 ${i + 1} 步`}
              className={`h-2 rounded-full transition-all ${
                i === demoStep ? "w-6 bg-indigo-500" : i < demoStep ? "w-2 bg-emerald-400" : "w-2 bg-slate-200"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function TreeSplitMultiplyDemo({
  grid,
  splitLeft = true,
  splitRight = true,
  revealed,
  showSum,
  caption,
}: {
  grid: AreaGridSpec;
  splitLeft?: boolean;
  splitRight?: boolean;
  revealed: number[];
  showSum?: boolean;
  caption: string;
}) {
  const [focusedPair, setFocusedPair] = useState<number | null>(null);
  const [showProcess, setShowProcess] = useState(true);
  const leftVal = Number(grid.rowLabels[0]) + Number(grid.rowLabels[1]);
  const rightVal = Number(grid.colLabels[0]) + Number(grid.colLabels[1]);

  useEffect(() => {
    setShowProcess(!showSum);
  }, [showSum]);

  const pairs = [
    { ri: 0, ci: 0, val: grid.cells[0] },
    { ri: 0, ci: 1, val: grid.cells[1] },
    { ri: 1, ci: 0, val: grid.cells[2] },
    { ri: 1, ci: 1, val: grid.cells[3] },
  ];

  const activePairIdx =
    focusedPair !== null
      ? focusedPair
      : revealed.length > 0
      ? revealed[revealed.length - 1]
      : null;
  const activePair = activePairIdx !== null ? pairs[activePairIdx] : null;

  return (
    <div className="space-y-2">
      {/* Unified Single Card: Tree-Branch Split + Combination Multiply / Vertical Addition */}
      <div className="bg-white/95 rounded-2xl border border-indigo-100 p-3 sm:p-4 space-y-2.5">
        <div className="flex items-start justify-center gap-3 sm:gap-6">
          {/* Left Number Split */}
          <div className="flex flex-col items-center">
            <div className="px-3 py-0.5 rounded-xl bg-indigo-500 text-white font-black text-base sm:text-lg shadow-2xs">
              {leftVal}
            </div>
            <div className={`flex flex-col items-center ${splitLeft ? "animate-skill-split" : "opacity-0"}`}>
              <svg viewBox="0 0 100 22" className="w-20 h-5 text-indigo-300" fill="none">
                <path d="M50 0 L22 20 M50 0 L78 20" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <div className="flex items-center gap-2">
                {grid.rowLabels.map((lbl, ri) => {
                  const lit = activePair?.ri === ri;
                  return (
                    <span
                      key={ri}
                      className={`min-w-[36px] text-center px-2 py-0.5 rounded-lg font-black text-sm transition-all duration-500 ${
                        lit
                          ? "bg-amber-300 text-amber-950 ring-2 ring-amber-400 scale-110"
                          : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                      }`}
                    >
                      {lbl}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-1 text-lg font-black text-slate-400">×</div>

          {/* Right Number Split */}
          <div className="flex flex-col items-center">
            <div className="px-3 py-0.5 rounded-xl bg-sky-500 text-white font-black text-base sm:text-lg shadow-2xs">
              {rightVal}
            </div>
            <div className={`flex flex-col items-center ${splitRight ? "animate-skill-split" : "opacity-0"}`}>
              <svg viewBox="0 0 100 22" className="w-20 h-5 text-sky-300" fill="none">
                <path d="M50 0 L22 20 M50 0 L78 20" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <div className="flex items-center gap-2">
                {grid.colLabels.map((lbl, ci) => {
                  const lit = activePair?.ci === ci;
                  return (
                    <span
                      key={ci}
                      className={`min-w-[36px] text-center px-2 py-0.5 rounded-lg font-black text-sm transition-all duration-500 ${
                        lit
                          ? "bg-amber-300 text-amber-950 ring-2 ring-amber-400 scale-110"
                          : "bg-sky-50 text-sky-700 border border-sky-200"
                      }`}
                    >
                      {lbl}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Combination Multiply -> Vertical Addition */}
        <div className="border-t border-dashed border-sky-100 pt-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-slate-400">
              {showProcess ? "对应组合相乘（点击行可高亮对照）" : "列竖式对齐相加"}
            </span>
            {showSum && (
              <button
                type="button"
                onClick={() => setShowProcess((v) => !v)}
                className="text-[11px] font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-2 py-0.5 rounded-lg transition-colors"
              >
                {showProcess ? "收起过程" : "显示算式"}
              </button>
            )}
          </div>

          <div className="w-fit mx-auto font-mono tabular-nums text-base sm:text-lg font-extrabold space-y-1 min-h-[124px]">
            {revealed.length > 0 && (
              <div className="flex items-center justify-end px-2 pb-0.5 text-[10px] font-sans font-extrabold text-slate-400">
                <span
                  className={`transition-all duration-700 overflow-hidden ${
                    showProcess ? "max-w-[140px] mr-2" : "max-w-0 mr-0"
                  }`}
                />
                <span className="w-4" />
                <div className="flex items-center">
                  {(grid.total.length >= 5 ? ["万", "千", "百", "十", "个"] : ["千", "百", "十", "个"]).map((lbl) => (
                    <span key={lbl} className="w-6 sm:w-7 text-center">
                      {lbl}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {revealed.length === 0 ? (
              <div className="text-xs font-sans font-bold text-slate-400 py-8 text-center">
                拆完数后，马上逐个飞入组合相乘…
              </div>
            ) : (
              pairs.map((p, idx) => {
                if (!revealed.includes(idx)) return null;
                const isFocused = activePairIdx === idx;
                const leftPad = grid.rowLabels[p.ri].padStart(2, "\u00A0");
                const rightPad = grid.colLabels[p.ci].padStart(2, "\u00A0");
                const colsLen = grid.total.length >= 5 ? 5 : 4;
                const paddedDigits = p.val.padStart(colsLen, " ").split("");
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setFocusedPair((cur) => (cur === idx ? null : idx))}
                    className={`w-full flex items-center justify-end rounded-lg px-2 py-0.5 animate-skill-fly transition-colors ${
                      isFocused ? "bg-amber-50 ring-1 ring-amber-300" : "hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`inline-block text-slate-500 transition-all duration-700 overflow-hidden whitespace-nowrap ${
                        showProcess ? "max-w-[140px] opacity-100 mr-2" : "max-w-0 opacity-0 mr-0"
                      }`}
                    >
                      {leftPad} × {rightPad} =
                    </span>
                    <span className="w-4 text-left text-xs text-slate-400 font-sans">
                      {!showProcess && idx === pairs.length - 1 ? "+" : ""}
                    </span>
                    <span className="flex items-center font-black text-slate-800">
                      {paddedDigits.map((ch, di) => (
                        <span key={di} className="w-6 sm:w-7 text-center">
                          {ch === " " ? "" : ch}
                        </span>
                      ))}
                    </span>
                  </button>
                );
              })
            )}

            {showSum && (
              <div className="border-t-2 border-slate-700 pt-1 px-2 flex items-center justify-end animate-skill-fly">
                <span
                  className={`transition-all duration-700 overflow-hidden ${
                    showProcess ? "max-w-[140px] mr-2" : "max-w-0 mr-0"
                  }`}
                />
                <span className="w-4 text-left text-xs text-emerald-600 font-sans font-black">=</span>
                <span className="flex items-center text-emerald-600 font-black text-lg sm:text-xl">
                  {grid.total
                    .padStart(grid.total.length >= 5 ? 5 : 4, " ")
                    .split("")
                    .map((ch, di) => (
                      <span key={di} className="w-6 sm:w-7 text-center">
                        {ch === " " ? "" : ch}
                      </span>
                    ))}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="text-xs font-bold text-indigo-800 bg-white/80 border border-indigo-100 rounded-xl px-3 py-1.5 text-center">
        {caption}
      </div>
    </div>
  );
}

export function SkillLearnWidget({ skill, onBackToDirectory, onStartPractice, onSpeakStep }: Props) {
  const spec = SKILL_INTERACTIVE_SPECS[skill.id];
  const [demoStep, setDemoStep] = useState(0);
  const [autoDemo, setAutoDemo] = useState(true);
  const autoTimerRef = useRef<number | null>(null);

  const totalDemoSteps = spec ? spec.demoSteps.length : skill.steps.length + 1;

  useEffect(() => {
    setDemoStep(0);
    setAutoDemo(true);
  }, [skill.id]);

  useEffect(() => {
    if (!autoDemo) {
      if (autoTimerRef.current !== null) {
        window.clearTimeout(autoTimerRef.current);
        autoTimerRef.current = null;
      }
      return;
    }
    if (demoStep >= totalDemoSteps - 1) {
      setAutoDemo(false);
      return;
    }
    const curFormulaStep = spec?.kind === "formula_fly" ? spec.demoSteps[demoStep] : undefined;
    const flyGroupCount = curFormulaStep
      ? curFormulaStep.tokens.filter((t) => t.fromIds && t.fromIds.length > 0).length
      : 0;
    const dwellMs = Math.max(2600, 1200 + flyGroupCount * 650);
    autoTimerRef.current = window.setTimeout(() => {
      setDemoStep((s) => Math.min(totalDemoSteps - 1, s + 1));
    }, dwellMs);
    return () => {
      if (autoTimerRef.current !== null) {
        window.clearTimeout(autoTimerRef.current);
        autoTimerRef.current = null;
      }
    };
  }, [autoDemo, demoStep, totalDemoSteps, spec]);

  const jumpToEnd = () => {
    setAutoDemo(false);
    const last = totalDemoSteps - 1;
    setDemoStep(last);
    if (onSpeakStep) {
      if (spec) onSpeakStep(spec.demoSteps[last].caption);
      else onSpeakStep(`${skill.example.question}。解：${skill.example.solution}`);
    }
  };

  return (
    <div className="w-full flex-1 min-h-0 flex flex-col gap-2">
      {/* Compact Mnemonic Strip */}
      <div className="rounded-xl bg-amber-50/70 px-2.5 py-1.5 flex items-center gap-1.5 shrink-0">
        <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <p className="text-xs font-extrabold text-amber-900/90 leading-snug">{skill.mnemonic}</p>
      </div>

      {/* Main Demo Stage */}
      <div className="w-full space-y-2">
        {spec?.storyHook && (
          <div className="text-xs font-bold text-slate-600 flex items-center gap-1.5 px-1">
            <span className="shrink-0">📖</span>
            <span>{spec.storyHook}</span>
          </div>
        )}

        {spec ? (
          <div className="rounded-2xl bg-gradient-to-br from-sky-50/80 to-indigo-50/60 border border-sky-100 p-2.5 sm:p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-white/80 text-sky-700 border border-sky-100">
                动画演示（{demoStep + 1} / {totalDemoSteps}）
              </span>
              <div className="flex items-center gap-1.5">
                {demoStep < totalDemoSteps - 1 && (
                  <button
                    type="button"
                    onClick={jumpToEnd}
                    className="px-2 py-1 rounded-lg text-[11px] font-bold bg-white/90 text-sky-700 hover:bg-white border border-sky-100"
                  >
                    全部展开
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setDemoStep(0);
                    setAutoDemo(true);
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-white/90 text-slate-600 hover:bg-white border border-slate-200/80"
                >
                  <RotateCcw className="w-3 h-3" />
                  重播
                </button>
              </div>
            </div>

            {spec.kind === "formula_fly" ? (
              <FormulaMorphDemo
                key={skill.id}
                steps={spec.demoSteps}
                demoStep={demoStep}
                onSelectStep={(idx) => {
                  setAutoDemo(false);
                  setDemoStep(idx);
                }}
              />
            ) : (
              <TreeSplitMultiplyDemo
                grid={spec.grid}
                splitLeft={spec.demoSteps[demoStep].splitLeft}
                splitRight={spec.demoSteps[demoStep].splitRight}
                revealed={spec.demoSteps[demoStep].revealedCells}
                showSum={spec.demoSteps[demoStep].showSum}
                caption={spec.demoSteps[demoStep].caption}
              />
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-gradient-to-br from-sky-50/80 to-indigo-50/60 border border-sky-100 p-2.5 sm:p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-white/80 text-sky-700 border border-sky-100">
                推导步骤（{demoStep + 1} / {totalDemoSteps}）
              </span>
              <div className="flex items-center gap-1.5">
                {demoStep < totalDemoSteps - 1 && (
                  <button
                    type="button"
                    onClick={jumpToEnd}
                    className="px-2 py-1 rounded-lg text-[11px] font-bold bg-white/90 text-sky-700 hover:bg-white border border-sky-100"
                  >
                    全部展开
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setDemoStep(0);
                    setAutoDemo(true);
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-white/90 text-slate-600 hover:bg-white border border-slate-200/80"
                >
                  <RotateCcw className="w-3 h-3" />
                  重播
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              {skill.steps.slice(0, Math.min(demoStep + 1, skill.steps.length)).map((st, sIdx) => {
                const isLatest = sIdx === demoStep;
                return (
                  <div
                    key={sIdx}
                    className={`rounded-xl px-3 py-2 flex items-center gap-2.5 animate-skill-fly ${
                      isLatest ? "bg-white border-2 border-sky-300 shadow-xs" : "bg-white/75 border border-slate-200/80"
                    }`}
                  >
                    <div className="w-6 h-6 rounded-full bg-sky-500 text-white font-black text-xs flex items-center justify-center shrink-0">
                      {sIdx + 1}
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-slate-800 leading-snug">{st}</p>
                  </div>
                );
              })}

              {demoStep >= skill.steps.length && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 space-y-0.5 animate-skill-fly">
                  <div className="text-[11px] font-extrabold text-emerald-700">经典例题</div>
                  <div className="text-xs sm:text-sm font-bold text-slate-800">{skill.example.question}</div>
                  <div className="text-xs sm:text-sm font-black text-emerald-700">解：{skill.example.solution}</div>
                </div>
              )}
            </div>

            <div className="rounded-xl bg-rose-50/80 border border-rose-200 px-3 py-2 flex items-start gap-2 text-rose-800">
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div className="text-xs font-bold leading-snug">
                <span className="font-black">易错避坑：</span>
                {skill.pitfall}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Unified Single Footer */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 shrink-0">
        <button
          type="button"
          onClick={onBackToDirectory}
          className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm active:scale-95"
        >
          <ChevronLeft className="w-4 h-4" />
          返回目录
        </button>

        <button
          type="button"
          onClick={onStartPractice}
          className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-extrabold text-xs sm:text-sm shadow active:scale-95"
        >
          <Play className="w-4 h-4" />
          开始练 5 题 →
        </button>
      </div>
    </div>
  );
}
