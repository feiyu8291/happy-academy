import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Grid2X2, Layers, Pause, Play, Search, Tag, Volume2, X } from "lucide-react";
import type { EnglishWord } from "../../types";
import { playSpeech, playSpeechAndWait, stopSpeech } from "../../utils/audio";

interface Props {
  words: EnglishWord[];
}

function getCategoryScene(category: string): { bg: string; badge: string } {
  if (category.includes("水果") || category.includes("Fruits")) {
    return { bg: "from-rose-50 via-amber-50 to-orange-50", badge: "bg-rose-100 text-rose-700" };
  }
  if (category.includes("动物") || category.includes("Animals")) {
    return { bg: "from-emerald-50 via-lime-50 to-teal-50", badge: "bg-emerald-100 text-emerald-700" };
  }
  if (category.includes("交通") || category.includes("Vehicles")) {
    return { bg: "from-sky-50 via-cyan-50 to-blue-50", badge: "bg-sky-100 text-sky-700" };
  }
  if (category.includes("自然") || category.includes("天气") || category.includes("季节")) {
    return { bg: "from-cyan-50 via-sky-50 to-indigo-50", badge: "bg-cyan-100 text-cyan-700" };
  }
  if (category.includes("饮食") || category.includes("Food")) {
    return { bg: "from-amber-50 via-yellow-50 to-orange-50", badge: "bg-amber-100 text-amber-800" };
  }
  if (category.includes("学校") || category.includes("School")) {
    return { bg: "from-indigo-50 via-blue-50 to-sky-50", badge: "bg-indigo-100 text-indigo-700" };
  }
  if (category.includes("颜色") || category.includes("Colors")) {
    return { bg: "from-pink-50 via-purple-50 to-amber-50", badge: "bg-purple-100 text-purple-700" };
  }
  return { bg: "from-emerald-50 via-teal-50 to-sky-50", badge: "bg-emerald-100 text-emerald-700" };
}

function formatCategoryLabel(category: string): string {
  if (category === "ALL") return "全部";
  const zh = category.replace(/[A-Za-z0-9·\s-]+$/g, "").trim();
  return zh || category;
}

export function WordCardsGrid({ words }: Props) {
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [viewMode, setViewMode] = useState<"card" | "grid">("grid");
  const [cardIndex, setCardIndex] = useState(0);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const loopTokenRef = useRef(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const { categories, categoryCounts } = useMemo(() => {
    const counts = new Map<string, number>();
    for (const w of words) {
      counts.set(w.category, (counts.get(w.category) || 0) + 1);
    }
    return {
      categories: ["ALL", ...Array.from(counts.keys())],
      categoryCounts: counts,
    };
  }, [words]);

  const selectCategory = (cat: string) => {
    setAutoPlaying(false);
    stopSpeech();
    setSelectedCategory(cat);
    setShowAllCategories(false);
  };

  const visibleWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return words.filter((w) => {
      if (selectedCategory !== "ALL" && w.category !== selectedCategory) return false;
      if (!q) return true;
      return w.word.toLowerCase().includes(q) || w.meaning_zh.toLowerCase().includes(q);
    });
  }, [words, selectedCategory, searchQuery]);

  useEffect(() => {
    setCardIndex(0);
    setAutoPlaying(false);
  }, [selectedCategory, searchQuery, words]);

  useEffect(() => {
    return () => {
      loopTokenRef.current += 1;
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    if (!autoPlaying || visibleWords.length === 0) {
      loopTokenRef.current += 1;
      return;
    }
    const token = ++loopTokenRef.current;
    const runLoop = async () => {
      let idx = cardIndex;
      while (idx < visibleWords.length) {
        if (loopTokenRef.current !== token) return;
        setCardIndex(idx);
        const w = visibleWords[idx];
        await playSpeechAndWait(w.word, "en");
        if (loopTokenRef.current !== token) return;
        if (w.example_sentence) {
          await new Promise((r) => setTimeout(r, 300));
          if (loopTokenRef.current !== token) return;
          await playSpeechAndWait(w.example_sentence, "en");
        }
        await new Promise((r) => setTimeout(r, 600));
        if (loopTokenRef.current !== token) return;
        idx += 1;
      }
      if (loopTokenRef.current === token) {
        setAutoPlaying(false);
      }
    };
    void runLoop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlaying, visibleWords]);

  const toggleAutoPlay = () => {
    if (autoPlaying) {
      loopTokenRef.current += 1;
      stopSpeech();
      setAutoPlaying(false);
    } else {
      setViewMode("card");
      setAutoPlaying(true);
    }
  };

  const currentWord = visibleWords[cardIndex] || visibleWords[0];
  const scene = currentWord ? getCategoryScene(currentWord.category) : getCategoryScene("");

  const goToCard = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(visibleWords.length - 1, nextIdx));
    setAutoPlaying(false);
    stopSpeech();
    setCardIndex(clamped);
    const target = visibleWords[clamped];
    if (target) {
      void playSpeech(target.word, "en");
    }
  };

  return (
    <div className="w-full space-y-2.5">
      {/* Row 1: Category Drawer Trigger + Search (List Mode) + Action Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div
            className={`inline-flex items-center rounded-full border overflow-hidden shrink-0 transition-all ${
              showAllCategories || selectedCategory !== "ALL"
                ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                : "bg-white border-emerald-100 text-slate-700"
            }`}
          >
            <button
              type="button"
              onClick={() => setShowAllCategories((v) => !v)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold hover:bg-black/5 transition-colors active:scale-95"
            >
              <Tag className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>
                {formatCategoryLabel(selectedCategory)} ({visibleWords.length})
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-emerald-600 shrink-0 transition-transform ${
                  showAllCategories ? "rotate-180" : ""
                }`}
              />
            </button>

            {selectedCategory !== "ALL" && (
              <button
                type="button"
                onClick={() => selectCategory("ALL")}
                aria-label="重置主题筛选"
                title="重置主题筛选"
                className="px-2 py-1.5 border-l border-emerald-200 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-100/70 transition-colors active:scale-95"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {viewMode === "grid" && (
            <div className="flex items-center gap-1.5 bg-white border border-emerald-100 rounded-full px-3 py-1 flex-1 min-w-[120px] max-w-[230px] shadow-xs focus-within:border-emerald-400">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜单词 / 中文"
                className="w-full text-xs outline-none bg-transparent text-slate-700 placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="清空搜索"
                  className="p-0.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleAutoPlay}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-extrabold shadow-xs transition-all active:scale-95 ${
              autoPlaying
                ? "bg-amber-400 text-slate-900 ring-2 ring-amber-200"
                : "bg-emerald-500 hover:bg-emerald-600 text-white"
            }`}
          >
            {autoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{autoPlaying ? "停止" : "自动连播"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (viewMode === "card") {
                loopTokenRef.current += 1;
                stopSpeech();
                setAutoPlaying(false);
                setViewMode("grid");
              } else {
                setAutoPlaying(false);
                setViewMode("card");
                if (currentWord) {
                  void playSpeech(currentWord.word, "en");
                }
              }
            }}
            title={viewMode === "card" ? "返回单词列表" : "进入闪卡模式"}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 ${
              viewMode === "card"
                ? "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                : "bg-purple-500 hover:bg-purple-600 text-white shadow-xs"
            }`}
          >
            {viewMode === "card" ? <Grid2X2 className="w-3.5 h-3.5" /> : <Layers className="w-3.5 h-3.5" />}
            <span>{viewMode === "card" ? "返回列表" : "闪卡模式"}</span>
          </button>
        </div>
      </div>

      {/* Expanded 25-Category Panel (on-demand) */}
      {showAllCategories && (
        <div className="bg-white rounded-2xl border-2 border-emerald-100 shadow-sm p-2.5 sm:p-3">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,96px),1fr))] gap-1.5">
            {categories.map((cat) => {
              const count = cat === "ALL" ? words.length : categoryCounts.get(cat) || 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => selectCategory(cat)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all text-center truncate ${
                    selectedCategory === cat
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-emerald-50/60 text-slate-700 hover:bg-emerald-100/80"
                  }`}
                >
                  {formatCategoryLabel(cat)} ({count})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {visibleWords.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 text-center text-slate-400 font-bold">暂无单词</div>
      ) : viewMode === "card" && currentWord ? (
        <div
          className="w-full max-w-lg mx-auto touch-pan-y select-none"
          onTouchStart={(e) => {
            const touch = e.touches[0];
            if (touch) {
              touchStartRef.current = { x: touch.clientX, y: touch.clientY };
            }
          }}
          onTouchEnd={(e) => {
            const start = touchStartRef.current;
            touchStartRef.current = null;
            const touch = e.changedTouches[0];
            if (!start || !touch) return;
            const dx = touch.clientX - start.x;
            const dy = touch.clientY - start.y;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
              if (dx < 0 && cardIndex < visibleWords.length - 1) {
                goToCard(cardIndex + 1);
              } else if (dx > 0 && cardIndex > 0) {
                goToCard(cardIndex - 1);
              }
            }
          }}
        >
          <div className="bg-white rounded-3xl shadow-md border-4 border-emerald-100 overflow-hidden">
            {/* Scene Illustration Banner */}
            <div className={`relative bg-gradient-to-br ${scene.bg} px-5 pt-3.5 pb-4 flex flex-col items-center border-b border-emerald-100`}>
              <div className="w-full flex items-center justify-between text-xs font-extrabold mb-2">
                <span className={`px-2.5 py-0.5 rounded-full ${scene.badge}`}>{currentWord.category}</span>
                <span className="text-slate-500 tabular-nums">
                  {cardIndex + 1} / {visibleWords.length}
                </span>
              </div>
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/85 shadow-sm border border-white flex items-center justify-center text-5xl sm:text-6xl">
                {currentWord.emoji}
              </div>
            </div>

            {/* Word & Example Sentence */}
            <div className="p-4 sm:p-6 space-y-3.5 text-center">
              <div className="space-y-1">
                <div className="flex items-center justify-center gap-2.5 flex-wrap">
                  <h2 className="text-3xl sm:text-4xl font-black text-slate-800 tracking-tight">
                    {currentWord.word}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlaying(false);
                      void playSpeech(currentWord.word, "en");
                    }}
                    className="p-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white shadow-xs active:scale-90 transition-all"
                    title="朗读单词"
                  >
                    <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                </div>
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  {currentWord.ipa && (
                    <span className="text-xs sm:text-sm font-mono font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg">
                      {currentWord.ipa}
                    </span>
                  )}
                  <span className="text-sm sm:text-base font-extrabold text-slate-600">{currentWord.meaning_zh}</span>
                </div>
              </div>

              {currentWord.example_sentence && (
                <div className="bg-amber-50/80 border-2 border-amber-200 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 text-left">
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-extrabold text-amber-700 mb-0.5">例句 Example</div>
                    <div className="text-sm sm:text-base font-extrabold text-slate-800 leading-snug">
                      {currentWord.example_sentence}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlaying(false);
                      void playSpeech(currentWord.example_sentence, "en");
                    }}
                    className="p-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-900 shadow-xs active:scale-90 transition-all shrink-0"
                    title="朗读例句"
                  >
                    <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                </div>
              )}

              {/* Card Navigation */}
              <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-slate-100">
                <button
                  type="button"
                  disabled={cardIndex === 0}
                  onClick={() => goToCard(cardIndex - 1)}
                  className="flex items-center gap-1 px-4 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm disabled:opacity-40 active:scale-95"
                >
                  <ChevronLeft className="w-4 h-4" />
                  上一张
                </button>

                <span className="text-xs font-extrabold text-slate-400 tabular-nums">
                  {cardIndex + 1} / {visibleWords.length}
                </span>

                <button
                  type="button"
                  disabled={cardIndex >= visibleWords.length - 1}
                  onClick={() => goToCard(cardIndex + 1)}
                  className="flex items-center gap-1 px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs sm:text-sm disabled:opacity-40 active:scale-95"
                >
                  下一张
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,150px),1fr))] gap-3 sm:gap-4">
          {visibleWords.map((w, idx) => (
            <div
              key={w.id}
              role="button"
              tabIndex={0}
              onClick={() => {
                setAutoPlaying(false);
                setCardIndex(idx);
                setViewMode("card");
                void playSpeech(w.word, "en");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setAutoPlaying(false);
                  setCardIndex(idx);
                  setViewMode("card");
                  void playSpeech(w.word, "en");
                }
              }}
              className="relative cursor-pointer bg-white rounded-3xl p-4 sm:p-5 shadow-sm hover:shadow-md border-2 border-emerald-100 active:scale-95 flex flex-col items-center text-center transition-all"
            >
              <button
                type="button"
                title="仅朗读单词"
                onClick={(e) => {
                  e.stopPropagation();
                  setAutoPlaying(false);
                  void playSpeech(w.word, "en");
                }}
                className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-600 active:scale-90 transition-all"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
              <div className="text-4xl sm:text-5xl mb-1.5">{w.emoji}</div>
              <div className="text-lg sm:text-xl font-extrabold text-slate-800">{w.word}</div>
              {w.ipa && <div className="text-xs font-mono font-bold text-emerald-600 mt-0.5">{w.ipa}</div>}
              <div className="text-xs sm:text-sm text-slate-500 mt-0.5">{w.meaning_zh}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
