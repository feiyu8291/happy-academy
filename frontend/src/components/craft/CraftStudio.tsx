import { useEffect, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Loader2, ShieldAlert, Sparkles, Volume2 } from "lucide-react";
import { CRAFT_SAFETY_META, type CraftTutorial } from "../../data/craftTutorials";
import { useSpeech } from "../../hooks/useSpeech";
import { stopSpeech } from "../../utils/audio";
import { QuizSections } from "../QuizSections";
import { CraftStepSvg } from "./CraftStepSvg";

interface Props {
  tutorial: CraftTutorial;
  onBack: () => void;
}

interface CraftDiscovery {
  question: string;
  options: string[];
  reveal: string;
}

function getCraftDiscovery(tutorial: CraftTutorial): CraftDiscovery {
  switch (tutorial.category) {
    case "folding":
      return {
        question: "✨ 趣味小发现：折纸时沿着中线对折，两边会怎么样？",
        options: ["完全重合（对称）", "一边大一边小"],
        reveal: "真棒！沿着中线对折后两边一模一样，这就是数学里的“轴对称”哦！",
      };
    case "cutting":
      return {
        question: "✨ 趣味小发现：用剪刀剪出图形时，我们用到了哪种线条？",
        options: ["直线和波浪曲线", "只有数字"],
        reveal: "太棒啦！剪纸能帮我们认识直线、曲线和各种好看的几何图形！",
      };
    case "plate_upcycle":
      return {
        question: "✨ 趣味小发现：把废旧纸盘/纸筒变成新玩具，这叫什么好习惯？",
        options: ["环保创意再利用", "浪费纸张"],
        reveal: "没错！动动巧手就能变废为宝，既好玩又保护地球妈妈！",
      };
    case "clay":
    default:
      return {
        question: "✨ 趣味小发现：揉一揉、压一压黏土，它的形状变了，重量会变吗？",
        options: ["重量不变（守恒）", "会变消失"],
        reveal: "观察真仔细！形状虽然变了，但同一块黏土的分量是不变的哦！",
      };
  }
}

export function CraftStudio({ tutorial, onBack }: Props) {
  const [stepIndex, setStepIndex] = useState(0);
  const [checkedMaterials, setCheckedMaterials] = useState<Record<number, boolean>>({});
  const [discoveryPicked, setDiscoveryPicked] = useState<string | null>(null);
  const { loadingKey, speak } = useSpeech();

  const totalSteps = 1 + tutorial.steps.length; // 0: materials, 1..N: steps
  const safety = CRAFT_SAFETY_META[tutorial.safety];
  const isMaterialStep = stepIndex === 0;
  const activeStep = isMaterialStep ? null : tutorial.steps[stepIndex - 1];

  const headingTitle = isMaterialStep
    ? "准备材料"
    : `第 ${stepIndex} 步：${activeStep?.title}`;
  const speakText = isMaterialStep
    ? `准备材料：${tutorial.materials.map((m) => m.name).join("，")}。安全提示：${tutorial.safetyNote}`
    : `${activeStep?.title}。${activeStep?.instruction}`;

  const toggleMaterial = (idx: number) => {
    setCheckedMaterials((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  useEffect(() => {
    setDiscoveryPicked(null);
  }, [tutorial.id]);

  useEffect(() => {
    stopSpeech();
    void speak("craft-step", speakText, "zh");
    return () => stopSpeech();
  }, [tutorial.id, stepIndex]);

  return (
    <div className="flex-1 p-2.5 sm:p-6 bg-gradient-to-b from-amber-50 to-orange-50 flex flex-col items-center w-full">
      <div className="w-full max-w-3xl mb-2 sm:mb-3 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        {Array.from({ length: totalSteps }).map((_, idx) => {
          const isCur = idx === stepIndex;
          const isViewed = idx < stepIndex;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setStepIndex(idx)}
              className={`px-2.5 sm:px-3 h-7 sm:h-9 rounded-full font-extrabold text-[11px] sm:text-xs border-2 transition-all ${
                isCur
                  ? "bg-amber-500 border-amber-600 text-white ring-2 ring-amber-400 ring-offset-1"
                  : isViewed
                    ? "bg-amber-100 border-amber-300 text-amber-800"
                    : "bg-white border-slate-200 text-slate-500 hover:border-amber-300"
              }`}
            >
              {idx === 0 ? "准备材料" : `第 ${idx} 步`}
            </button>
          );
        })}
      </div>

      <div className="quiz-canvas border-amber-100 pt-3 sm:pt-11 mt-1 sm:mt-2">
        <div
          className={`hidden sm:flex absolute top-3.5 right-4 z-10 pointer-events-none px-3.5 py-1 rounded-full font-extrabold text-xs border shadow-xs items-center gap-1.5 ${safety.badgeCls}`}
        >
          <span>{safety.label}</span>
          <span>· {safety.age}</span>
        </div>

        <div className="quiz-canvas-heading flex flex-row items-center justify-between gap-2 bg-amber-50 border-2 border-amber-100 rounded-2xl p-2.5 sm:p-4">
          <div className="text-left min-w-0 flex-1">
            <div className="text-sm sm:text-lg font-extrabold text-slate-800 truncate">{headingTitle}</div>
          </div>
          <button
            type="button"
            disabled={loadingKey === "craft-step"}
            onClick={() => void speak("craft-step", speakText, "zh")}
            className="flex items-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-6 sm:py-3 rounded-xl sm:rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-sm sm:text-base shadow active:scale-95 disabled:opacity-70 shrink-0 transition-all"
          >
            {loadingKey === "craft-step" ? (
              <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
            ) : (
              <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
            )}
            <span className="sm:hidden">{loadingKey === "craft-step" ? "加载中" : "朗读"}</span>
            <span className="hidden sm:inline">{loadingKey === "craft-step" ? "加载中..." : "朗读这一步"}</span>
          </button>
        </div>

        <QuizSections
          key={stepIndex}
          question={
            isMaterialStep ? (
              <div className="w-full max-w-3xl flex flex-col items-center gap-2.5 sm:gap-5">
                <div className="w-full rounded-2xl bg-rose-50 border-2 border-rose-200 px-3 sm:px-4 py-2 sm:py-3 flex items-start gap-2 text-rose-800">
                  <ShieldAlert className="w-4 h-4 sm:w-5 sm:h-5 text-rose-500 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm font-bold leading-relaxed">
                    <span className="font-black">安全小贴士：</span>
                    {tutorial.safetyNote}
                  </div>
                </div>

                <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3.5">
                  {tutorial.materials.map((mat, idx) => {
                    const checked = Boolean(checkedMaterials[idx]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleMaterial(idx)}
                        className={`p-2.5 sm:p-4 rounded-2xl border-2 border-b-4 flex items-center gap-2.5 sm:gap-3.5 text-left active:scale-95 transition-all ${
                          checked
                            ? "bg-emerald-50 border-emerald-400 text-emerald-900"
                            : "bg-white hover:bg-amber-50 border-amber-200 text-slate-800"
                        }`}
                      >
                        <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-amber-50 flex items-center justify-center text-xl sm:text-3xl shrink-0">
                          {mat.emoji}
                        </div>
                        <span className="font-extrabold text-sm sm:text-base flex-1">{mat.name}</span>
                        <span
                          className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center border-2 shrink-0 ${
                            checked
                              ? "bg-emerald-500 border-emerald-600 text-white"
                              : "bg-white border-slate-300 text-transparent"
                          }`}
                        >
                          <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              activeStep && (
                <div className="w-full max-w-4xl flex flex-col md:flex-row items-center justify-center gap-3 sm:gap-6 md:gap-10">
                  <div className="shrink-0">
                    <CraftStepSvg kind={activeStep.svgKind} />
                  </div>
                  <div className="flex-1 max-w-md space-y-2 sm:space-y-3 text-center md:text-left">
                    <div className="hidden sm:inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
                      {tutorial.emoji} {tutorial.title} · 步骤 {stepIndex} / {tutorial.steps.length}
                    </div>
                    <p className="text-base sm:text-xl font-extrabold text-slate-800 leading-relaxed">
                      {activeStep.instruction}
                    </p>
                    {activeStep.tip && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-2xl bg-sky-50 border border-sky-200 text-sky-800 text-xs sm:text-sm font-bold">
                        <Sparkles className="w-4 h-4 text-sky-500 shrink-0" />
                        <span>小窍门：{activeStep.tip}</span>
                      </div>
                    )}
                    {stepIndex === totalSteps - 1 && (() => {
                      const disc = getCraftDiscovery(tutorial);
                      return (
                        <div className="rounded-2xl bg-amber-50 border-2 border-amber-200 p-3 text-left space-y-2">
                          <div className="text-xs font-extrabold text-amber-900">{disc.question}</div>
                          {!discoveryPicked ? (
                            <div className="flex flex-wrap gap-2">
                              {disc.options.map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => {
                                    setDiscoveryPicked(opt);
                                    void speak("craft-disc", disc.reveal, "zh");
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-900 text-xs font-extrabold active:scale-95"
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                              {disc.reveal}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )
            )
          }
        />

        <div className="quiz-canvas-footer">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            className="flex items-center gap-1 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm disabled:opacity-40 active:scale-95"
          >
            <ChevronLeft className="w-4 h-4" />
            上一步
          </button>

          <span className="text-xs sm:text-sm font-bold text-slate-500">
            {isMaterialStep ? "材料准备" : `第 ${stepIndex} / ${tutorial.steps.length} 步`}
          </span>

          {stepIndex + 1 < totalSteps ? (
            <button
              type="button"
              onClick={() => setStepIndex((i) => Math.min(totalSteps - 1, i + 1))}
              className="flex items-center gap-1 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs sm:text-sm active:scale-95"
            >
              下一步
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs sm:text-sm active:scale-95"
            >
              返回列表
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
