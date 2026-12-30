import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Volume2 } from "lucide-react";
import { api } from "../../api";
import type { EnglishWord } from "../../types";
import { playFeedbackTone, playSpeech, preloadSpeech, stopSpeech } from "../../utils/audio";
import { QuizSections } from "../QuizSections";
import { QuizProgressDots, type QuestionTrackStatus } from "../QuizProgressDots";

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface SortRound {
  catA: string;
  catB: string;
  items: EnglishWord[];
}

interface DragState {
  word: EnglishWord;
  startX: number;
  startY: number;
  x: number;
  y: number;
  moved: boolean;
  hoverCat: string | null;
}

interface Props {
  words: EnglishWord[];
  onStarsUpdated: (stars: number) => void;
}

export function WordSortGame({ words, onStarsUpdated }: Props) {
  const [rounds, setRounds] = useState<SortRound[]>([]);
  const [index, setIndex] = useState(0);
  const [trackMap, setTrackMap] = useState<
    Record<number, { status: QuestionTrackStatus; sortedMap: Record<number, string>; hadWrong: boolean; submitted: boolean }>
  >({});
  const [selectedWord, setSelectedWord] = useState<EnglishWord | null>(null);
  const [wrongBasket, setWrongBasket] = useState<string | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [finished, setFinished] = useState(false);

  const activeRef = useRef(true);
  const navTokenRef = useRef(0);
  const basketRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const initRounds = () => {
    navTokenRef.current += 1;
    stopSpeech();
    const byCat = new Map<string, EnglishWord[]>();
    for (const w of words) {
      const list = byCat.get(w.category) || [];
      list.push(w);
      byCat.set(w.category, list);
    }
    const eligibleCats = Array.from(byCat.entries()).filter(([, list]) => list.length >= 3);
    if (eligibleCats.length < 2) return;

    const built: SortRound[] = [];
    for (let r = 0; r < 5; r++) {
      const pickedCats = shuffle(eligibleCats).slice(0, 2);
      const [catA, listA] = pickedCats[0];
      const [catB, listB] = pickedCats[1];
      const items = shuffle([...shuffle(listA).slice(0, 3), ...shuffle(listB).slice(0, 3)]);
      built.push({ catA, catB, items });
    }
    setRounds(built);
    setIndex(0);
    setTrackMap({});
    setSelectedWord(null);
    setWrongBasket(null);
    setDragState(null);
    setFinished(false);
  };

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
      navTokenRef.current += 1;
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    initRounds();
  }, [words]);

  const cur = rounds[index];
  const curTrack = trackMap[index] || {
    status: "pending" as QuestionTrackStatus,
    sortedMap: {},
    hadWrong: false,
    submitted: false,
  };

  useEffect(() => {
    if (!cur) return;
    cur.items.forEach((w) => {
      void preloadSpeech(w.word, "en");
    });
  }, [cur]);

  const goTo = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= rounds.length) return;
    navTokenRef.current += 1;
    setSelectedWord(null);
    setWrongBasket(null);
    setDragState(null);
    stopSpeech();
    setIndex(nextIdx);
  };

  const tryPlaceWord = async (wordObj: EnglishWord, targetCategory: string) => {
    if (!cur || curTrack.sortedMap[wordObj.id]) return;
    const token = navTokenRef.current;

    if (wordObj.category === targetCategory) {
      playFeedbackTone(true);
      const nextSorted = { ...curTrack.sortedMap, [wordObj.id]: targetCategory };
      const allDone = Object.keys(nextSorted).length === cur.items.length;
      const nextStatus: QuestionTrackStatus = allDone
        ? curTrack.hadWrong
          ? "fixed"
          : "correct"
        : curTrack.status;

      setTrackMap((prev) => ({
        ...prev,
        [index]: {
          ...curTrack,
          status: nextStatus,
          sortedMap: nextSorted,
          submitted: allDone ? true : curTrack.submitted,
        },
      }));
      setSelectedWord(null);

      if (allDone && !curTrack.submitted) {
        try {
          const res = await api.submitEnglish({
            level_code: wordObj.level_code,
            item_key: `sort:${cur.catA}:${cur.catB}`,
            question_payload: {
              mode: "word_sort",
              prompt: `${cur.catA} vs ${cur.catB}`,
              answer: "sorted_6",
            },
            is_correct: !curTrack.hadWrong,
          });
          if (activeRef.current) onStarsUpdated(res.stars);
        } catch {
          // Ignore
        }
      }

      if (allDone) {
        setTimeout(() => {
          if (!activeRef.current || navTokenRef.current !== token) return;
          if (index + 1 < rounds.length) setIndex((i) => i + 1);
          else setFinished(true);
        }, 700);
      }
    } else {
      playFeedbackTone(false);
      setWrongBasket(targetCategory);
      setTrackMap((prev) => ({
        ...prev,
        [index]: { ...curTrack, status: "wrong", hadWrong: true },
      }));
      setTimeout(() => {
        if (!activeRef.current || navTokenRef.current !== token) return;
        setWrongBasket(null);
      }, 500);
    }
  };

  const hitTestBasket = (clientX: number, clientY: number): string | null => {
    if (!cur) return null;
    for (const cat of [cur.catA, cur.catB]) {
      const el = basketRefs.current[cat];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        return cat;
      }
    }
    return null;
  };

  useEffect(() => {
    if (!dragState) return;
    const onMove = (e: PointerEvent) => {
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      const moved = dragState.moved || Math.hypot(dx, dy) > 8;
      const hoverCat = moved ? hitTestBasket(e.clientX, e.clientY) : null;
      setDragState((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY, moved, hoverCat } : null));
    };
    const onUp = (e: PointerEvent) => {
      const finalMoved = dragState.moved || Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY) > 8;
      const droppedCat = finalMoved ? hitTestBasket(e.clientX, e.clientY) : null;
      const wordObj = dragState.word;
      setDragState(null);
      if (droppedCat) {
        void tryPlaceWord(wordObj, droppedCat);
      } else if (!finalMoved) {
        setSelectedWord((prev) => (prev?.id === wordObj.id ? null : wordObj));
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragState, cur, curTrack]);

  if (rounds.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-8 text-center text-slate-500 font-bold">
        当前等级分类词不足，请切换其他等级。
      </div>
    );
  }

  if (finished) {
    const score = Object.values(trackMap).filter((t) => t.status === "correct" || t.status === "fixed").length;
    return (
      <div className="bg-white rounded-3xl p-8 max-w-md w-full mx-auto text-center shadow-xl border-4 border-emerald-200 space-y-5">
        <div className="text-7xl">🧺</div>
        <h2 className="text-3xl font-extrabold text-slate-800">单词分类完成！</h2>
        <p className="text-xl text-slate-600">
          完成 <span className="text-emerald-600 font-extrabold">{score}</span> / {rounds.length} 组分类
        </p>
        <button
          type="button"
          onClick={initRounds}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold shadow"
        >
          <RotateCcw className="w-5 h-5" />
          再来一轮
        </button>
      </div>
    );
  }

  if (!cur) return null;
  const statuses: QuestionTrackStatus[] = rounds.map((_, i) => trackMap[i]?.status || "pending");
  const remainingWords = cur.items.filter((w) => !curTrack.sortedMap[w.id]);

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col items-center select-none">
      <div className="w-full max-w-3xl">
        <QuizProgressDots total={rounds.length} currentIndex={index} statuses={statuses} onSelectIndex={goTo} accentColor="emerald" />
      </div>

      <div className="quiz-canvas border-emerald-100 pt-3 sm:pt-11 mt-1.5 sm:mt-3">
        <div className="quiz-canvas-heading flex items-center justify-between gap-2 bg-emerald-50 border-2 border-emerald-100 rounded-2xl p-2.5 sm:p-4">
          <div className="text-sm sm:text-lg font-extrabold text-slate-800">单词归类</div>
        </div>

        <QuizSections
          key={index}
          question={(
            <>

              <div className="w-full max-w-3xl min-h-[84px] bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-3 flex flex-wrap items-center justify-center gap-2.5">
                {remainingWords.length === 0 ? (
                  <span className="text-sm font-extrabold text-emerald-600">✓ 全部归类完成！</span>
                ) : (
                  remainingWords.map((w) => {
                    const isSel = selectedWord?.id === w.id;
                    const isDraggingThis = dragState?.moved && dragState.word.id === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          void playSpeech(w.word, "en");
                          setDragState({
                            word: w,
                            startX: e.clientX,
                            startY: e.clientY,
                            x: e.clientX,
                            y: e.clientY,
                            moved: false,
                            hoverCat: null,
                          });
                        }}
                        className={`touch-none flex items-center gap-2 px-4 py-2.5 rounded-2xl border-2 font-extrabold text-sm sm:text-base transition-all cursor-grab active:cursor-grabbing ${
                          isDraggingThis
                            ? "opacity-30 scale-95 border-slate-300 bg-slate-100"
                            : isSel
                              ? "bg-amber-100 border-amber-400 text-slate-900 ring-2 ring-amber-200 scale-105"
                              : "bg-white hover:bg-emerald-50 border-slate-200 text-slate-800 shadow-xs"
                        }`}
                      >
                        <span className="text-xl">{w.emoji}</span>
                        <span>{w.word}</span>
                        <Volume2 className="w-3.5 h-3.5 text-emerald-500" />
                      </button>
                    );
                  })
                )}
              </div>

              <div className="w-full max-w-3xl grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[cur.catA, cur.catB].map((cat) => {
                  const itemsInCat = cur.items.filter((w) => curTrack.sortedMap[w.id] === cat);
                  const isWrong = wrongBasket === cat;
                  const isHover = dragState?.moved && dragState.hoverCat === cat;
                  return (
                    <button
                      key={cat}
                      ref={(el) => {
                        basketRefs.current[cat] = el;
                      }}
                      type="button"
                      disabled={!selectedWord && !dragState?.moved}
                      onClick={() => {
                        if (selectedWord) void tryPlaceWord(selectedWord, cat);
                      }}
                      className={`rounded-2xl border-2 p-4 text-left transition-all min-h-[130px] flex flex-col justify-between ${
                        isWrong
                          ? "bg-rose-50 border-rose-400 ring-2 ring-rose-200"
                          : isHover
                            ? "bg-emerald-100 border-emerald-500 ring-4 ring-emerald-200 scale-[1.02]"
                            : selectedWord
                              ? "bg-emerald-50/60 hover:bg-emerald-100/70 border-emerald-400 cursor-pointer active:scale-99"
                              : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
                        <span className="font-extrabold text-slate-800 text-sm sm:text-base">🧺 {cat}</span>
                        <span className="text-xs font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-full">
                          {itemsInCat.length} / 3
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        {itemsInCat.map((w) => (
                          <span
                            key={w.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-extrabold"
                          >
                            <span>{w.emoji}</span>
                            <span>{w.word}</span>
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        />

        <div className="quiz-canvas-footer">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => goTo(index - 1)}
            className="flex items-center gap-1 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm disabled:opacity-40 active:scale-95"
          >
            <ChevronLeft className="w-4 h-4" />
            上一组
          </button>
          <span className="text-xs sm:text-sm font-bold text-slate-500">
            第 {index + 1} / {rounds.length} 组
          </span>
          {index + 1 < rounds.length ? (
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              className="flex items-center gap-1 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs sm:text-sm active:scale-95"
            >
              下一组
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setFinished(true)}
              className="flex items-center gap-1 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold text-xs sm:text-sm active:scale-95"
            >
              完成本组
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {dragState?.moved && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 flex items-center gap-2 px-4 py-2.5 rounded-2xl border-2 border-emerald-500 bg-white shadow-2xl font-extrabold text-base text-slate-800 scale-105"
          style={{ left: dragState.x, top: dragState.y }}
        >
          <span className="text-xl">{dragState.word.emoji}</span>
          <span>{dragState.word.word}</span>
        </div>
      )}
    </div>
  );
}
