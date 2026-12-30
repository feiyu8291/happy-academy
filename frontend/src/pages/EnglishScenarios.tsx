import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Award, MessageCircle } from "lucide-react";
import { api } from "../api";
import type { BreadcrumbItem } from "../components/Breadcrumb";
import { ExamModal } from "../components/ExamModal";
import { LearningLayout } from "../components/LearningLayout";
import { LevelSidebarMenu } from "../components/LevelSidebarMenu";
import { StageMapView } from "../components/StageMapView";
import { DialoguePlayer, englishTitle } from "../components/english/DialoguePlayer";
import {
  ENG_ACTIVITY_CARDS,
  ENG_SUB_MODES,
  EnglishLobby,
  type EngActivityType,
  type EngSubMode,
} from "../components/english/EnglishLobby";
import { ListenPickGame } from "../components/english/ListenPickGame";
import { PhonicsGame } from "../components/english/PhonicsGame";
import { SentenceFillGame } from "../components/english/SentenceFillGame";
import { SpellBlocksGame } from "../components/english/SpellBlocksGame";
import { WordCardsGrid } from "../components/english/WordCardsGrid";
import { WordMatchGame } from "../components/english/WordMatchGame";
import { WordSortGame } from "../components/english/WordSortGame";
import type { EnglishScenario, EnglishWord, SubjectAssessment, User } from "../types";

interface Props {
  user: User;
  onStarsUpdated: (stars: number) => void;
  onUserUpdated?: (patch: { stars: number; subject_levels: Record<string, string> }) => void;
  breadcrumbs: BreadcrumbItem[];
  subjectSidebar: ReactNode;
}

const LEVEL_OPTIONS = [
  { code: "ALL", label: "All", sub: "全部" },
  { code: "K1", label: "K1", sub: "Pre-A1" },
  { code: "K2", label: "K2", sub: "Pre-A1" },
  { code: "K3", label: "K3", sub: "Starters" },
  { code: "G1", label: "G1", sub: "Level 1" },
  { code: "G2", label: "G2", sub: "Movers" },
  { code: "G3", label: "G3", sub: "Flyers" },
];

const LEGACY_MAP: Record<string, string> = {
  "Pre-A1-0": "K2",
  "Pre-A1-1": "K3",
};

export function EnglishScenarios({ user, onStarsUpdated, onUserUpdated, breadcrumbs, subjectSidebar }: Props) {
  const rawLevel = user.subject_levels.english || "K1";
  const defaultLevel = LEGACY_MAP[rawLevel] || rawLevel;

  const [activeActivity, setActiveActivity] = useState<EngActivityType | null>(null);
  const [activeSubMode, setActiveSubMode] = useState<EngSubMode | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<string>("ALL");
  const [scenarios, setScenarios] = useState<EnglishScenario[]>([]);
  const [allWords, setAllWords] = useState<EnglishWord[]>([]);
  const [activeScenario, setActiveScenario] = useState<EnglishScenario | null>(null);
  const [assess, setAssess] = useState<SubjectAssessment | null>(null);
  const [showExam, setShowExam] = useState(false);
  const [activeStage, setActiveStage] = useState<{ levelCode: string; stageCode: string; title: string; words?: EnglishWord[] } | null>(null);
  const [stageResult, setStageResult] = useState<{ earned_stars: number; passed: boolean } | null>(null);

  useEffect(() => {
    void api.getAssessment().then((r) => setAssess(r.english)).catch(() => {});
  }, [user.stars]);

  useEffect(() => {
    void api.getScenarios(selectedLevel === "ALL" ? undefined : selectedLevel).then(setScenarios);
  }, [selectedLevel]);

  useEffect(() => {
    void api.getWords().then(setAllWords);
  }, []);

  const activeWordPool = useMemo(() => {
    if (selectedLevel === "ALL") return allWords;
    const filtered = allWords.filter((w) => w.level_code === selectedLevel);
    return filtered.length >= 4 ? filtered : allWords;
  }, [allWords, selectedLevel]);

  const exitToLobby = () => {
    setActiveActivity(null);
    setActiveSubMode(null);
    setActiveScenario(null);
    setActiveStage(null);
    setStageResult(null);
  };

  if (!activeActivity) {
    return (
      <LearningLayout breadcrumbs={breadcrumbs} sidebar={subjectSidebar}>
        <div className="space-y-4">
          {assess?.current_exam_ready && (
            <button
              onClick={() => setShowExam(true)}
              className="w-full p-4 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 text-slate-900 font-extrabold shadow-sm flex items-center justify-between active:scale-99"
            >
              <span className="flex items-center gap-2">
                <Award className="w-5 h-5" />
                英语 {assess.current_level} 练习已达标！点击参加升级考级（90 分晋级 +5⭐）
              </span>
              <span className="px-3 py-1 rounded-xl bg-white/80 text-xs">立即考级 →</span>
            </button>
          )}
          <EnglishLobby
            onSelectType={(t) => {
              setActiveActivity(t);
              setActiveSubMode(null);
              setActiveScenario(null);
              setActiveStage(null);
              setSelectedLevel(defaultLevel === "ALL" ? "ALL" : "ALL");
            }}
          />
          {showExam && assess && (
            <ExamModal
              subject="english"
              levelCode={assess.current_level}
              onClose={() => setShowExam(false)}
              onCompleted={(res) => {
                onUserUpdated?.({ stars: res.stars, subject_levels: res.subject_levels });
                void api.getAssessment().then((r) => setAssess(r.english));
              }}
            />
          )}
        </div>
      </LearningLayout>
    );
  }

  const activeCard = ENG_ACTIVITY_CARDS.find((c) => c.key === activeActivity);
  const currentTitle = activeCard ? `${activeCard.title} · ${activeCard.zhTitle}` : "";

  // Level 3: Dialogue player (immersive, no left sidebar)
  if (activeScenario) {
    return (
      <LearningLayout
        breadcrumbs={[
          ...breadcrumbs,
          { label: currentTitle, onClick: () => setActiveScenario(null) },
          { label: englishTitle(activeScenario.title) },
        ]}
        alignBreadcrumbWithContent
      >
        <DialoguePlayer
          scenario={activeScenario}
          onExitToLobby={exitToLobby}
          onExit={() => setActiveScenario(null)}
          onStarsUpdated={onStarsUpdated}
        />
      </LearningLayout>
    );
  }

  // Level 3: Mixed stage challenge (immersive, no left sidebar)
  if (activeActivity === "mixed" && activeStage) {
    return (
      <LearningLayout
        breadcrumbs={[
          ...breadcrumbs,
          {
            label: currentTitle,
            onClick: () => {
              setActiveStage(null);
              setStageResult(null);
            },
          },
          { label: activeStage.title },
        ]}
        alignBreadcrumbWithContent
        className="bg-gradient-to-b from-emerald-50 to-teal-50"
      >
        <div className="min-h-[calc(100dvh-104px)] p-4 sm:p-6 flex flex-col items-center">
          {stageResult && (
            <div className="w-full max-w-2xl mb-4 px-5 py-3 rounded-2xl bg-amber-100 text-amber-900 font-extrabold text-center">
              {stageResult.passed
                ? `🎉 关卡过关！评定 ${"★".repeat(stageResult.earned_stars)}（全局星星奖励已发放）`
                : "正确率未达 60%，再试一次即可解锁下一关！"}
            </div>
          )}
          <ListenPickGame
            words={activeStage.words || activeWordPool}
            onStarsUpdated={onStarsUpdated}
            onFinished={(score, total) => {
              if (!stageResult) {
                void api
                  .submitStageResult({
                    subject: "english",
                    level_code: activeStage.levelCode,
                    stage_code: activeStage.stageCode,
                    score,
                    total,
                  })
                  .then((res) => {
                    setStageResult({ earned_stars: res.earned_stars, passed: res.passed });
                    onStarsUpdated(res.stars);
                  })
                  .catch(() => {});
              }
            }}
          />
        </div>
      </LearningLayout>
    );
  }

  // Level 3: Sub-mode practice (immersive, no left sidebar)
  if (activeSubMode) {
    const subInfo = ENG_SUB_MODES.find((s) => s.key === activeSubMode);
    return (
      <LearningLayout
        breadcrumbs={[
          ...breadcrumbs,
          { label: currentTitle, onClick: () => setActiveSubMode(null) },
          { label: subInfo ? `${subInfo.title} · ${subInfo.zhTitle}` : activeSubMode },
        ]}
        alignBreadcrumbWithContent
        className="bg-gradient-to-b from-emerald-50 to-teal-50"
      >
        <div className="min-h-[calc(100dvh-104px)] p-2.5 sm:p-6 w-full flex flex-col items-center">
          {activeSubMode === "listen_pick" && (
            <ListenPickGame words={activeWordPool} onStarsUpdated={onStarsUpdated} />
          )}
          {activeSubMode === "phonics_spell" && (
            <SpellBlocksGame
              words={activeWordPool}
              levelCode={selectedLevel}
              spellMode="phonics_chunk"
              onStarsUpdated={onStarsUpdated}
            />
          )}
          {activeSubMode === "spell_blocks" && (
            <SpellBlocksGame
              words={activeWordPool}
              levelCode={selectedLevel}
              spellMode="letter"
              onStarsUpdated={onStarsUpdated}
            />
          )}
          {activeSubMode === "phonics" && (
            <PhonicsGame levelCode={selectedLevel} onStarsUpdated={onStarsUpdated} />
          )}
          {activeSubMode === "sentence_fill" && (
            <SentenceFillGame words={activeWordPool} onStarsUpdated={onStarsUpdated} />
          )}
          {activeSubMode === "word_match" && (
            <WordMatchGame words={activeWordPool} onStarsUpdated={onStarsUpdated} />
          )}
          {activeSubMode === "word_sort" && (
            <WordSortGame words={activeWordPool} onStarsUpdated={onStarsUpdated} />
          )}
        </div>
      </LearningLayout>
    );
  }

  const levelSidebar = (
    <LevelSidebarMenu
      items={LEVEL_OPTIONS}
      activeCode={selectedLevel}
      onSelect={setSelectedLevel}
      accent="emerald"
    />
  );

  if (activeActivity === "mixed") {
    return (
      <LearningLayout
        breadcrumbs={[...breadcrumbs, { label: currentTitle }]}
        sidebar={levelSidebar}
        mobileSplitSidebar
        className="bg-gradient-to-b from-emerald-50 to-teal-50"
      >
        <StageMapView
          subject="english"
          selectedLevel={selectedLevel}
          userStars={user.stars}
          accentColor="emerald"
          onStartStage={(lvl, stageCode, title) => {
            setSelectedLevel(lvl);
            setStageResult(null);
            void api.getStageQuestions("english", lvl, stageCode).then((res) => {
              setActiveStage({
                levelCode: lvl,
                stageCode,
                title,
                words: res.words && res.words.length >= 4 ? res.words : undefined,
              });
            });
          }}
          onPlacementCompleted={(res) => {
            setSelectedLevel(res.assigned_level);
            onUserUpdated?.({ stars: user.stars, subject_levels: res.subject_levels });
          }}
        />
      </LearningLayout>
    );
  }

  const subModes = ENG_SUB_MODES.filter((s) => s.group === activeActivity);

  return (
    <LearningLayout
      breadcrumbs={[...breadcrumbs, { label: currentTitle }]}
      sidebar={levelSidebar}
      mobileSplitSidebar
      className="bg-gradient-to-b from-emerald-50 to-teal-50"
    >
      {(activeActivity === "phonics_group" || activeActivity === "vocab_group") && (
        <div className="w-full">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-2.5 sm:gap-3.5 w-full">
            {subModes.map((sub) => (
              <button
                key={sub.key}
                type="button"
                onClick={() => setActiveSubMode(sub.key)}
                className={`bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-xs hover:shadow-lg border-2 sm:border-3 ${sub.color} transition-all active:scale-95 text-left flex items-center gap-3`}
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center text-2xl shrink-0">
                  {sub.emoji}
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h2 className="text-sm lg:text-base font-extrabold text-slate-800 leading-snug truncate">
                    {sub.title}
                  </h2>
                  <p className="text-slate-500 text-xs font-semibold truncate">{sub.zhTitle}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {activeActivity === "scenarios" && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-2.5 sm:gap-3.5 w-full">
          {scenarios.map((sc) => (
            <button
              key={sc.id}
              onClick={() => setActiveScenario(sc)}
              className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-xs hover:shadow-xl border-2 sm:border-3 border-emerald-100 hover:border-emerald-400 transition-all active:scale-95 flex flex-col justify-center gap-1.5 sm:gap-2 text-left"
            >
              <div className="flex items-center gap-2.5 w-full min-w-0">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-100 flex items-center justify-center text-xl sm:text-2xl shrink-0">
                  {sc.scene_emoji}
                </div>
                <h2 className="text-sm lg:text-base font-extrabold text-slate-800 leading-snug line-clamp-2 flex-1 min-w-0">
                  {englishTitle(sc.title)}
                </h2>
                <span className="text-[10px] sm:text-[11px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 shrink-0">
                  {sc.level_code}
                </span>
              </div>
              <p className="hidden sm:flex text-slate-500 text-xs items-center gap-1 w-full">
                <MessageCircle className="w-3.5 h-3.5" />
                {sc.turns.length} Turns
              </p>
            </button>
          ))}
        </div>
      )}

      {activeActivity === "words" && <WordCardsGrid words={activeWordPool} />}
    </LearningLayout>
  );
}
