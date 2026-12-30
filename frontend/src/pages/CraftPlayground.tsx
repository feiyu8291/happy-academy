import { useState, type ReactNode } from "react";
import { Clock } from "lucide-react";
import type { BreadcrumbItem } from "../components/Breadcrumb";
import { LearningLayout } from "../components/LearningLayout";
import { LevelSidebarMenu } from "../components/LevelSidebarMenu";
import { CraftLobby } from "../components/craft/CraftLobby";
import { CraftStudio } from "../components/craft/CraftStudio";
import {
  CRAFT_CATEGORY_CARDS,
  CRAFT_SAFETY_META,
  CRAFT_TUTORIALS,
  type CraftCategory,
  type CraftLevel,
  type CraftTutorial,
} from "../data/craftTutorials";

interface Props {
  breadcrumbs: BreadcrumbItem[];
  subjectSidebar: ReactNode;
}

const LEVELS: { code: "ALL" | CraftLevel; label: string; sub: string }[] = [
  { code: "ALL", label: "All", sub: "全部年龄" },
  { code: "K1", label: "K1", sub: "3-4岁 绿标" },
  { code: "K2-K3", label: "K2-K3", sub: "4-6岁 黄标" },
  { code: "G1-G2", label: "G1-G2", sub: "6-8岁 橙标" },
];

export function CraftPlayground({ breadcrumbs, subjectSidebar }: Props) {
  const [activeCategory, setActiveCategory] = useState<CraftCategory | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<"ALL" | CraftLevel>("ALL");
  const [activeTutorial, setActiveTutorial] = useState<CraftTutorial | null>(null);

  // Level 1: Category Lobby
  if (!activeCategory) {
    return (
      <LearningLayout breadcrumbs={breadcrumbs} sidebar={subjectSidebar}>
        <CraftLobby
          onSelectCategory={(cat) => {
            setActiveCategory(cat);
            setSelectedLevel("ALL");
          }}
        />
      </LearningLayout>
    );
  }

  const catInfo = CRAFT_CATEGORY_CARDS.find((c) => c.key === activeCategory);
  const catTitle = catInfo?.title || "手工教程";

  // Level 3: Immersive Step-by-Step Studio (no left sidebar)
  if (activeTutorial) {
    return (
      <LearningLayout
        breadcrumbs={[
          ...breadcrumbs,
          { label: catTitle, onClick: () => setActiveTutorial(null) },
          { label: activeTutorial.title },
        ]}
        alignBreadcrumbWithContent
        className="bg-gradient-to-b from-amber-50 to-orange-50"
      >
        <CraftStudio
          key={activeTutorial.id}
          tutorial={activeTutorial}
          onBack={() => setActiveTutorial(null)}
        />
      </LearningLayout>
    );
  }

  // Level 2: Left Age/Safety Sidebar + Right Tutorial Cards
  const levelSidebar = (
    <LevelSidebarMenu
      items={LEVELS}
      activeCode={selectedLevel}
      onSelect={(code) => setSelectedLevel(code as typeof selectedLevel)}
      accent="amber"
      title="年龄筛选"
    />
  );

  const tutorials = CRAFT_TUTORIALS.filter(
    (t) => t.category === activeCategory && (selectedLevel === "ALL" || t.level === selectedLevel)
  );

  return (
    <LearningLayout
      breadcrumbs={[...breadcrumbs, { label: catTitle }]}
      sidebar={levelSidebar}
      mobileSplitSidebar
      className="bg-gradient-to-b from-amber-50 to-orange-50"
    >
      <div className="space-y-4 w-full">
        {tutorials.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center text-slate-500 font-bold border-2 border-amber-100">
            该年龄段下暂无此类教程
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,235px),1fr))] gap-2.5 sm:gap-3.5 w-full">
            {tutorials.map((tut) => {
              const safety = CRAFT_SAFETY_META[tut.safety];
              return (
                <button
                  key={tut.id}
                  type="button"
                  onClick={() => setActiveTutorial(tut)}
                  className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-xs hover:shadow-lg border-2 sm:border-3 border-amber-100 hover:border-amber-400 transition-all active:scale-95 text-left flex items-center gap-3"
                >
                  <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center text-2xl shrink-0">
                    {tut.emoji}
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm lg:text-base font-extrabold text-slate-800 leading-snug truncate">
                        {tut.title}
                      </h2>
                      <span className={`text-[10px] sm:text-[11px] font-extrabold px-1.5 sm:px-2 py-0.5 rounded-full border shrink-0 ${safety.badgeCls}`}>
                        {tut.level}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-slate-500 text-xs truncate flex-1">{tut.summary}</p>
                      <span className="inline-flex text-[11px] font-bold text-slate-400 items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3" />
                        {tut.duration}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </LearningLayout>
  );
}
