import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, PenTool, Play, RotateCcw, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { api } from "../../api";
import {
  MATH_SKILLS,
  SKILL_STAGE_META,
  type MathSkillItem,
  type SkillStage,
} from "../../data/mathSkills";
import { playFeedbackTone } from "../../utils/audio";
import { generateSkillPractice, type SkillPracticeQuestion } from "../../utils/mathSkillPractice";
import {
  ANIMATED_PRACTICE_SKILL_IDS,
  generateAnimatedPractice,
  type AnimatedPracticeQuestion,
} from "../../utils/skillAnimatedPracticeGen";
import type { BreadcrumbItem } from "../Breadcrumb";
import { FeedbackBubble } from "../FeedbackBubble";
import { LearningLayout } from "../LearningLayout";
import { LevelSidebarMenu } from "../LevelSidebarMenu";
import { QuizProgressDots, type QuestionTrackStatus } from "../QuizProgressDots";
import { QuizSections } from "../QuizSections";
import { MathScratchpad } from "./MathScratchpad";
import { SkillAnimatedPractice } from "./SkillAnimatedPractice";
import { SkillLearnWidget } from "./SkillLearnWidget";

interface Props {
  breadcrumbs: BreadcrumbItem[];
  defaultStage?: "ALL" | SkillStage;
  onStarsUpdated: (stars: number) => void;
}

export function SkillLibraryView({ breadcrumbs, defaultStage = "ALL", onStarsUpdated }: Props) {
  const [selectedStage, setSelectedStage] = useState<"ALL" | SkillStage>(defaultStage);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCategoryPanel, setShowCategoryPanel] = useState(false);
  const [activeSkill, setActiveSkill] = useState<MathSkillItem | null>(null);

  // Practice quiz state
  const [inPractice, setInPractice] = useState(false);
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [practiceQs, setPracticeQs] = useState<SkillPracticeQuestion[]>([]);
  const [animatedQs, setAnimatedQs] = useState<AnimatedPracticeQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [trackMap, setTrackMap] = useState<
    Record<number, { status: QuestionTrackStatus; wrongOpts: string[]; chosen?: string; submitted?: boolean }>
  >({});
  const [finished, setFinished] = useState(false);
  const autoTimerRef = useRef<number | null>(null);

  const clearAutoTimer = () => {
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearAutoTimer();
    };
  }, []);

  const stageFiltered = useMemo(
    () => MATH_SKILLS.filter((s) => selectedStage === "ALL" || s.stage === selectedStage),
    [selectedStage]
  );

  const categories = useMemo(
    () => ["ALL", ...Array.from(new Set(stageFiltered.map((s) => s.category)))],
    [stageFiltered]
  );

  const skills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stageFiltered.filter((s) => {
      if (selectedCategory !== "ALL" && s.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.mnemonic.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.gradeTag.toLowerCase().includes(q)
      );
    });
  }, [stageFiltered, selectedCategory, searchQuery]);

  const useAnimated = Boolean(activeSkill && ANIMATED_PRACTICE_SKILL_IDS.has(activeSkill.id));
  const totalQs = useAnimated ? animatedQs.length : practiceQs.length;
  const curPracticeQ = inPractice && !finished && !useAnimated ? practiceQs[qIndex] : undefined;
  const curAnimQ = inPractice && !finished && useAnimated ? animatedQs[qIndex] : undefined;

  const startPractice = (skill: MathSkillItem) => {
    clearAutoTimer();
    if (ANIMATED_PRACTICE_SKILL_IDS.has(skill.id)) {
      setAnimatedQs(generateAnimatedPractice(skill.id, 5));
      setPracticeQs([]);
    } else {
      setPracticeQs(generateSkillPractice(skill.id, 5));
      setAnimatedQs([]);
    }
    setQIndex(0);
    setTrackMap({});
    setFinished(false);
    setShowScratchpad(false);
    setInPractice(true);
  };

  const handleAnimatedSolved = (hadWrong: boolean) => {
    if (!activeSkill || !curAnimQ) return;
    const nextStatus: QuestionTrackStatus = hadWrong ? "fixed" : "correct";
    setTrackMap((prev) => ({
      ...prev,
      [qIndex]: { status: nextStatus, wrongOpts: [], submitted: true },
    }));
    void api
      .submitMath({
        level_code: activeSkill.gradeTag,
        item_key: `skill:${activeSkill.id}:anim:${qIndex}`,
        question_payload: {
          prompt: curAnimQ.prompt,
          kind: curAnimQ.kind,
        },
        is_correct: true,
      })
      .then((res) => onStarsUpdated(res.stars))
      .catch(() => {});

    clearAutoTimer();
    const targetIdx = qIndex;
    autoTimerRef.current = window.setTimeout(() => {
      if (targetIdx + 1 >= animatedQs.length) setFinished(true);
      else setQIndex(targetIdx + 1);
    }, 1200);
  };

  const handlePracticeAnswer = (chosen: string) => {
    if (!activeSkill || !curPracticeQ) return;
    const curTrack = trackMap[qIndex] || { status: "pending" as QuestionTrackStatus, wrongOpts: [] };
    if (curTrack.status === "correct" || curTrack.status === "fixed") return;
    if (curTrack.wrongOpts.includes(chosen)) return;

    const ok = chosen === curPracticeQ.answer;
    const nextWrong = ok ? curTrack.wrongOpts : [...curTrack.wrongOpts, chosen];
    const nextStatus: QuestionTrackStatus = ok ? (curTrack.wrongOpts.length > 0 ? "fixed" : "correct") : "wrong";

    setTrackMap((prev) => ({
      ...prev,
      [qIndex]: { status: nextStatus, wrongOpts: nextWrong, chosen, submitted: true },
    }));
    playFeedbackTone(ok);

    if (!curTrack.submitted) {
      void api
        .submitMath({
          level_code: activeSkill.gradeTag,
          item_key: `skill:${activeSkill.id}:${qIndex}`,
          question_payload: {
            prompt: curPracticeQ.prompt,
            options: curPracticeQ.options,
            answer: curPracticeQ.answer,
            explanation: curPracticeQ.explanation,
          },
          is_correct: ok,
        })
        .then((res) => onStarsUpdated(res.stars))
        .catch(() => {});
    }

    if (ok) {
      clearAutoTimer();
      const targetIdx = qIndex;
      autoTimerRef.current = window.setTimeout(() => {
        if (targetIdx + 1 >= practiceQs.length) setFinished(true);
        else setQIndex(targetIdx + 1);
      }, 1350);
    }
  };

  // Level 3: Practice Mode
  const clickableDirectoryCrumbs: BreadcrumbItem[] = breadcrumbs.map((b, i) =>
    i === breadcrumbs.length - 1
      ? {
          ...b,
          onClick: () => {
            clearAutoTimer();
            setInPractice(false);
            setActiveSkill(null);
          },
        }
      : b
  );

  if (activeSkill && inPractice) {
    const practiceBreadcrumbs: BreadcrumbItem[] = [
      ...clickableDirectoryCrumbs,
      {
        label: activeSkill.title,
        onClick: () => {
          clearAutoTimer();
          setInPractice(false);
        },
      },
      { label: "随堂检验" },
    ];

    if (finished) {
      const score = Object.values(trackMap).filter((t) => t.status === "correct" || t.status === "fixed").length;
      return (
        <LearningLayout breadcrumbs={practiceBreadcrumbs} alignBreadcrumbWithContent>
          <div className="min-h-[calc(100vh-104px)] flex flex-col items-center justify-center p-6 bg-gradient-to-b from-amber-50 to-sky-50 text-center">
            <div className="text-7xl mb-4">🎉</div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-800 mb-2">专题巩固完成！</h2>
            <p className="text-lg sm:text-xl text-slate-600 mb-6">
              答对 <span className="font-extrabold text-emerald-600">{score}</span> / {totalQs} 题
            </p>
            <div className="flex gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => setInPractice(false)}
                className="px-6 py-3 rounded-2xl bg-white border-2 border-slate-200 font-bold text-slate-700 active:scale-95"
              >
                返回技巧卡片
              </button>
              <button
                type="button"
                onClick={() => startPractice(activeSkill)}
                className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-indigo-500 text-white font-extrabold shadow active:scale-95"
              >
                <RotateCcw className="w-5 h-5" />
                再练 5 题
              </button>
            </div>
          </div>
        </LearningLayout>
      );
    }

    const curTrack = trackMap[qIndex] || { status: "pending" as QuestionTrackStatus, wrongOpts: [] };
    const isResolved = curTrack.status === "correct" || curTrack.status === "fixed";

    return (
      <LearningLayout breadcrumbs={practiceBreadcrumbs} alignBreadcrumbWithContent>
        <div className="min-h-[calc(100vh-104px)] p-2.5 sm:p-5 bg-gradient-to-b from-indigo-50/70 to-sky-50 flex flex-col items-center">
          <div className="w-full max-w-3xl mb-1.5 sm:mb-2.5">
            <QuizProgressDots
              total={totalQs}
              currentIndex={qIndex}
              statuses={Array.from({ length: totalQs }, (_, idx) => trackMap[idx]?.status || "pending")}
              onSelectIndex={(i) => {
                clearAutoTimer();
                setQIndex(i);
              }}
              accentColor="sky"
            />
          </div>

          {(curAnimQ || curPracticeQ) && (
            <div className="w-full max-w-6xl flex flex-col lg:flex-row items-start justify-center gap-4">
            <div className="relative w-full max-w-3xl flex-1 min-w-0 bg-white rounded-3xl border-2 border-indigo-100 shadow-lg p-3 sm:p-5 space-y-3">
              {curTrack.status !== "pending" && (
                <FeedbackBubble
                  key={`${qIndex}-${curTrack.status}`}
                  variant={curTrack.status}
                  text={
                    curTrack.status === "correct"
                      ? "✓ 答对啦！+1 ⭐"
                      : curTrack.status === "fixed"
                        ? "✓ 订正成功！"
                        : "✕ 再想想！"
                  }
                />
              )}

              <div className="bg-indigo-50/90 border border-indigo-100 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="text-sm sm:text-base font-extrabold text-slate-800 leading-snug text-left min-w-0 flex-1">
                  {curAnimQ ? curAnimQ.prompt : curPracticeQ?.prompt}
                </div>
                <button
                  type="button"
                  onClick={() => setShowScratchpad((s) => !s)}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border font-bold text-xs shrink-0 transition-all active:scale-95 ${
                    showScratchpad
                      ? "bg-amber-500 text-white border-transparent shadow-xs"
                      : "bg-white hover:bg-amber-50 text-slate-700 border-indigo-200"
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>{showScratchpad ? "收起草稿" : "草稿纸"}</span>
                </button>
              </div>

              {curAnimQ ? (
                <div className="w-full">
                  <SkillAnimatedPractice
                    question={curAnimQ}
                    alreadySolved={isResolved}
                    onSolved={handleAnimatedSolved}
                  />
                </div>
              ) : curPracticeQ ? (
                <QuizSections
                  key={qIndex}
                  question={
                    isResolved ? (
                      <div className="w-full max-w-xl rounded-2xl bg-emerald-50 border-2 border-emerald-200 px-4 py-3 text-emerald-900 text-xs sm:text-sm font-bold flex items-start gap-2">
                        <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>解析：{curPracticeQ.explanation}</span>
                      </div>
                    ) : (
                      <div className="w-full max-w-xl rounded-2xl bg-amber-50/70 border border-amber-200 px-3.5 py-2 text-amber-800 text-xs font-bold text-center">
                        💡 {activeSkill.mnemonic}
                      </div>
                    )
                  }
                  answer={
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-4 w-full max-w-2xl">
                      {curPracticeQ.options.map((opt) => {
                        const isAns = opt === curPracticeQ.answer;
                        const isWrongTried = curTrack.wrongOpts.includes(opt);
                        let cls = "bg-sky-500 hover:bg-sky-600 text-white border-sky-700";
                        let mark: string | null = null;
                        if (isResolved && isAns) {
                          cls = "bg-emerald-500 text-white border-emerald-700 ring-4 ring-emerald-200";
                          mark = "✓";
                        } else if (isWrongTried) {
                          cls = "bg-rose-100 text-rose-400 border-rose-200";
                          mark = "✕";
                        } else if (isResolved) {
                          cls = "bg-sky-200 text-white border-sky-300 opacity-65";
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={isResolved || isWrongTried}
                            onClick={() => handlePracticeAnswer(opt)}
                            className={`py-3.5 sm:py-5 px-3 rounded-2xl border-b-4 font-extrabold text-base sm:text-2xl shadow active:scale-95 transition-all flex items-center justify-center gap-1.5 ${cls}`}
                          >
                            <span className="truncate">{opt}</span>
                            {mark && <span>{mark}</span>}
                          </button>
                        );
                      })}
                    </div>
                  }
                />
              ) : null}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={qIndex === 0}
                  onClick={() => {
                    clearAutoTimer();
                    setQIndex((i) => Math.max(0, i - 1));
                  }}
                  className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs sm:text-sm disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                  上一题
                </button>
                <span className="text-xs sm:text-sm font-bold text-slate-500">
                  第 {qIndex + 1} / {totalQs} 题
                </span>
                <button
                  type="button"
                  onClick={() => {
                    clearAutoTimer();
                    if (qIndex + 1 < totalQs) setQIndex((i) => i + 1);
                    else setFinished(true);
                  }}
                  className="flex items-center gap-1 px-4 py-2 rounded-xl bg-indigo-500 text-white font-extrabold text-xs sm:text-sm"
                >
                  {qIndex + 1 < totalQs ? "下一题" : "完成"}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <MathScratchpad
              open={showScratchpad}
              onClose={() => setShowScratchpad(false)}
              resetKey={`${activeSkill.id}-${qIndex}`}
              promptSummary={curAnimQ ? curAnimQ.prompt : curPracticeQ?.prompt}
            />
            </div>
          )}
        </div>
      </LearningLayout>
    );
  }

  // Level 2: Skill Detail Card
  if (activeSkill) {
    const detailBreadcrumbs: BreadcrumbItem[] = [
      ...clickableDirectoryCrumbs,
      { label: activeSkill.title },
    ];
    return (
      <LearningLayout breadcrumbs={detailBreadcrumbs} alignBreadcrumbWithContent>
        <div className="min-h-[calc(100vh-104px)] p-2.5 sm:p-5 bg-gradient-to-b from-amber-50/70 to-sky-50 flex flex-col items-center">
          <div className="w-full max-w-3xl bg-white rounded-3xl border-2 border-amber-100 shadow-lg p-3 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 bg-amber-50 border border-amber-200/80 rounded-2xl px-3 py-2">
              <span className="text-lg sm:text-xl shrink-0">{activeSkill.emoji}</span>
              <span className="text-[10px] sm:text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900 shrink-0">
                {activeSkill.gradeTag}
              </span>
              <h1 className="text-sm sm:text-base font-extrabold text-slate-800 truncate min-w-0 flex-1">
                {activeSkill.title}
              </h1>
            </div>

            <SkillLearnWidget
              skill={activeSkill}
              onBackToDirectory={() => setActiveSkill(null)}
              onStartPractice={() => startPractice(activeSkill)}
            />
          </div>
        </div>
      </LearningLayout>
    );
  }

  // Level 1: Split-column Skill Directory
  const stageSidebar = (
    <LevelSidebarMenu
      items={SKILL_STAGE_META}
      activeCode={selectedStage}
      onSelect={(code) => {
        setSelectedStage(code as "ALL" | SkillStage);
        setSelectedCategory("ALL");
      }}
      accent="indigo"
      title="学段专题"
    />
  );

  return (
    <LearningLayout
      breadcrumbs={breadcrumbs}
      sidebar={stageSidebar}
      mobileSplitSidebar
      className="bg-gradient-to-b from-indigo-50/60 to-sky-50"
    >
      <div className="space-y-3 w-full">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 bg-white border border-indigo-100 rounded-2xl px-3 py-1.5 flex-1 min-w-[160px] shadow-xs focus-within:border-indigo-400">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`搜索技巧、口诀或专题（${stageFiltered.length} 项）`}
                className="w-full text-xs sm:text-sm outline-none bg-transparent"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="清空搜索"
                  className="p-0.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div
              className={`inline-flex items-center rounded-2xl border overflow-hidden shrink-0 transition-all ${
                showCategoryPanel || selectedCategory !== "ALL"
                  ? "bg-indigo-50 border-indigo-300 text-indigo-700"
                  : "bg-white border-indigo-100 text-slate-600"
              }`}
            >
              <button
                type="button"
                onClick={() => setShowCategoryPanel((v) => !v)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold hover:bg-black/5 transition-colors active:scale-95"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>{selectedCategory === "ALL" ? `专题 (${skills.length})` : `${selectedCategory} (${skills.length})`}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${showCategoryPanel ? "rotate-180" : ""}`}
                />
              </button>

              {selectedCategory !== "ALL" && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("ALL");
                    setShowCategoryPanel(false);
                  }}
                  aria-label="重置专题筛选"
                  title="重置专题筛选"
                  className="px-2 py-1.5 border-l border-indigo-200 text-indigo-500 hover:text-indigo-700 hover:bg-indigo-100/70 transition-colors active:scale-95"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {showCategoryPanel && (
            <div className="bg-white rounded-2xl border border-indigo-100 shadow-sm p-2.5 sm:p-3">
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,110px),1fr))] gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setShowCategoryPanel(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all text-center truncate ${
                      selectedCategory === cat
                        ? "bg-indigo-500 text-white shadow-2xs"
                        : "bg-indigo-50/50 text-slate-700 hover:bg-indigo-100/80"
                    }`}
                  >
                    {cat === "ALL" ? `全部 (${stageFiltered.length})` : cat}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {skills.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center text-slate-400 font-bold">没有找到匹配的技巧</div>
        ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-2.5 sm:gap-3.5 w-full">
          {skills.map((sk) => (
            <button
              key={sk.id}
              type="button"
              onClick={() => setActiveSkill(sk)}
              className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-3.5 shadow-xs hover:shadow-md border-2 border-indigo-100 hover:border-indigo-400 transition-all active:scale-95 text-left flex items-center gap-3 h-full"
            >
              <div className="w-11 h-11 rounded-xl bg-indigo-50 flex items-center justify-center text-2xl shrink-0">
                {sk.emoji}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-800 leading-snug line-clamp-2">
                  {sk.title}
                </h3>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[10px] sm:text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 shrink-0">
                    {sk.gradeTag}
                  </span>
                  <p className="text-[11px] text-slate-400 truncate min-w-0 flex-1">{sk.example.question}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
        )}
      </div>
    </LearningLayout>
  );
}
