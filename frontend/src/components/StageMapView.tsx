import { useEffect, useRef, useState } from "react";
import { Lock, Play, Star, Zap } from "lucide-react";
import { api } from "../api";
import type { StageMapResponse } from "../types";
import { PlacementQuizModal } from "./PlacementQuizModal";

interface Props {
  subject: "math" | "chinese" | "english";
  selectedLevel: string;
  userStars: number;
  accentColor?: "sky" | "rose" | "emerald";
  onStartStage: (levelCode: string, stageCode: string, stageTitle: string) => void;
  onPlacementCompleted?: (res: { assigned_level: string; subject_levels: Record<string, string> }) => void;
}

const THEME_MAP = {
  sky: {
    cardBorder: "border-sky-200 border-b-sky-300 hover:border-sky-400 hover:border-b-sky-500",
    activeBorder: "border-sky-400 border-b-sky-500 ring-2 ring-sky-200 bg-sky-50/60",
    pill: "bg-sky-100/80 text-sky-800",
    btn: "bg-sky-500 hover:bg-sky-600 text-white",
  },
  rose: {
    cardBorder: "border-rose-200 border-b-rose-300 hover:border-rose-400 hover:border-b-rose-500",
    activeBorder: "border-rose-400 border-b-rose-500 ring-2 ring-rose-200 bg-rose-50/60",
    pill: "bg-rose-100/80 text-rose-800",
    btn: "bg-rose-500 hover:bg-rose-600 text-white",
  },
  emerald: {
    cardBorder: "border-emerald-200 border-b-emerald-300 hover:border-emerald-400 hover:border-b-emerald-500",
    activeBorder: "border-emerald-400 border-b-emerald-500 ring-2 ring-emerald-200 bg-emerald-50/60",
    pill: "bg-emerald-100/80 text-emerald-800",
    btn: "bg-emerald-500 hover:bg-emerald-600 text-white",
  },
};

/**
 * Renders the 1..N stage matrix grouped by level (K1-G2) with 3D tactile blocks,
 * auto-scrolling to the next unpassed stage and exposing the Placement Quiz modal.
 */
export function StageMapView({
  subject,
  selectedLevel,
  userStars,
  accentColor = "sky",
  onStartStage,
  onPlacementCompleted,
}: Props) {
  const [stageMap, setStageMap] = useState<StageMapResponse | null>(null);
  const [showPlacement, setShowPlacement] = useState(false);
  const nextStageRef = useRef<HTMLButtonElement | null>(null);

  const loadMap = () => {
    void api.getStageMap(subject).then(setStageMap).catch(() => {});
  };

  useEffect(() => {
    loadMap();
  }, [subject]);

  useEffect(() => {
    if (stageMap && nextStageRef.current) {
      nextStageRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [stageMap, selectedLevel]);

  const theme = THEME_MAP[accentColor];

  if (!stageMap) {
    return (
      <div className="bg-white rounded-2xl p-6 text-center text-slate-500 font-bold border-2 border-slate-100">
        正在加载闯关路线...
      </div>
    );
  }

  const visibleGroups =
    selectedLevel === "ALL"
      ? stageMap.levels
      : stageMap.levels.filter((g) => g.level_code === selectedLevel);

  const visibleStages = visibleGroups.flatMap((g) => g.units.flatMap((u) => u.stages));
  const visibleCleared = visibleStages.filter((s) => s.passed).length;
  const visibleTotal = visibleStages.length;
  const visibleStarsEarned = visibleStages.reduce((acc, s) => acc + s.stars, 0);
  const visibleStarsMax = visibleTotal * 3;

  return (
    <div className="space-y-3 w-full">
      <div className="md:sticky md:top-[6.2rem] md:z-10 flex flex-wrap items-center justify-between gap-2 bg-white/95 md:backdrop-blur-md rounded-2xl px-4 py-2.5 shadow-sm border-2 border-slate-100">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-extrabold text-slate-800">
          <span>
            {selectedLevel === "ALL" ? "全部等级" : visibleGroups[0]?.label} · {visibleCleared}/{visibleTotal} 关
          </span>
          <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 whitespace-nowrap">
            {visibleStarsEarned}/{visibleStarsMax} ★
          </span>
          <span className="text-[11px] font-bold text-slate-400 hidden sm:inline">
            · 总星星 {userStars} ⭐ · 每关 10 题
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPlacement(true)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-100/90 hover:bg-amber-200 text-amber-900 font-bold text-xs active:scale-95 transition-all whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5" />
            定级跳关
          </button>
          <button
            type="button"
            onClick={() =>
              onStartStage(
                stageMap.next_stage.level_code,
                stageMap.next_stage.stage_code,
                `第 ${stageMap.next_stage.order} 关 · ${stageMap.next_stage.title}`
              )
            }
            className={`flex items-center gap-1 px-3.5 py-1.5 rounded-xl font-extrabold text-xs shadow-sm active:scale-95 transition-all whitespace-nowrap ${theme.btn}`}
          >
            <Play className="w-3 h-3 fill-current" />
            继续第 {stageMap.next_stage.order} 关
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {visibleGroups.map((group) => {
          const allStages = group.units.flatMap((u) => u.stages);
          const groupStars = allStages.reduce((acc, s) => acc + s.stars, 0);
          const groupMaxStars = allStages.length * 3;
          const firstOrder = allStages[0]?.order ?? 1;
          const lastOrder = allStages[allStages.length - 1]?.order ?? firstOrder;

          return (
            <div key={group.level_code} className="bg-white rounded-2xl p-3 sm:p-4 border-2 border-slate-100 shadow-sm space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                  <span className={`text-[11px] sm:text-xs font-extrabold px-2 sm:px-2.5 py-0.5 rounded-full whitespace-nowrap ${theme.pill}`}>
                    {group.label}
                  </span>
                  <span className="text-[11px] sm:text-xs font-bold text-slate-400 whitespace-nowrap">
                    <span className="hidden sm:inline">第 {firstOrder}~{lastOrder} 关 · </span>
                    已过 {group.cleared_count}/{group.total_count}
                  </span>
                </div>
                <span className="text-[11px] sm:text-xs font-extrabold text-amber-600 whitespace-nowrap shrink-0">
                  {groupStars}/{groupMaxStars} ★
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 sm:gap-2.5 pt-1">
                {allStages.map((st) => {
                  const isNext =
                    stageMap.next_stage.level_code === st.level_code &&
                    stageMap.next_stage.stage_code === st.stage_code;
                  const locked = !st.unlocked;

                  return (
                    <button
                      key={`${st.level_code}-${st.stage_code}`}
                      ref={isNext ? nextStageRef : undefined}
                      type="button"
                      disabled={locked}
                      title={st.is_unit_exam ? `${st.unit_title} · ${st.desc}` : `${st.title}（${st.desc}）`}
                      onClick={() =>
                        onStartStage(st.level_code, st.stage_code, `第 ${st.order} 关 · ${st.title}`)
                      }
                      className={`scroll-mt-40 relative rounded-2xl p-2 transition-all text-center flex flex-col items-center justify-between gap-2 min-h-[104px] ${
                        locked
                          ? st.is_unit_exam
                            ? "border-2 bg-amber-50/30 border-amber-200/70 opacity-65 cursor-not-allowed"
                            : "border-2 bg-slate-50/70 border-slate-100 opacity-60 cursor-not-allowed"
                          : st.is_unit_exam
                            ? isNext
                              ? "border-2 border-b-[5px] bg-amber-50 border-amber-400 border-b-amber-500 ring-2 ring-amber-200 shadow-sm hover:shadow active:translate-y-[2px] active:border-b-2"
                              : "border-2 border-b-[5px] bg-amber-50/80 border-amber-300 border-b-amber-400 hover:border-amber-400 shadow-sm hover:shadow active:translate-y-[2px] active:border-b-2"
                            : isNext
                              ? `border-2 border-b-[5px] ${theme.activeBorder} shadow-sm hover:shadow active:translate-y-[2px] active:border-b-2`
                              : `border-2 border-b-[5px] bg-white ${theme.cardBorder} shadow-sm hover:shadow active:translate-y-[2px] active:border-b-2`
                      }`}
                    >
                      {/* 轻顶：浅色小胶囊 + 锁/当前点 */}
                      <div className="w-full flex items-center justify-between gap-1">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                            st.is_unit_exam
                              ? "bg-amber-200/70 text-amber-900"
                              : isNext
                                ? theme.pill
                                : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {st.is_unit_exam
                            ? `第${st.order}关·测评`
                            : `第${st.order}关${st.step_label && st.step_label !== "闯关" ? `·${st.step_label}` : ""}`}
                        </span>
                        {locked ? (
                          <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                        ) : isNext ? (
                          <span className="w-2 h-2 rounded-full bg-amber-400 ring-2 ring-amber-200 shrink-0" />
                        ) : null}
                      </div>

                      {/* 重中：深色粗体主角（单行不折行） */}
                      <div
                        className={`text-xs font-extrabold whitespace-nowrap truncate w-full px-0.5 ${
                          locked ? "text-slate-500" : "text-slate-800"
                        }`}
                      >
                        {st.is_unit_exam ? "🏆 单元测评" : st.title}
                      </div>

                      {/* 稳底：圆角星星底座 */}
                      <div
                        className={`w-full rounded-xl py-1 flex items-center justify-center gap-1 ${
                          st.stars > 0
                            ? "bg-amber-50/90"
                            : st.is_unit_exam
                              ? "bg-amber-100/40"
                              : "bg-slate-100/70"
                        }`}
                      >
                        {[1, 2, 3].map((n) => (
                          <Star
                            key={n}
                            className={`w-3.5 h-3.5 ${
                              n <= st.stars ? "text-amber-400 fill-amber-400" : "text-slate-300/80 fill-slate-300/60"
                            }`}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {showPlacement && (
        <PlacementQuizModal
          subject={subject}
          onClose={() => setShowPlacement(false)}
          onCompleted={(res) => {
            setStageMap(res.stage_map);
            onPlacementCompleted?.({
              assigned_level: res.assigned_level,
              subject_levels: res.subject_levels,
            });
            setShowPlacement(false);
          }}
        />
      )}
    </div>
  );
}
