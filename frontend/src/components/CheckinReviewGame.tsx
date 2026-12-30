import { useEffect, useMemo, useState } from "react";
import { RotateCcw, Sparkles, Volume2 } from "lucide-react";
import { api } from "../api";
import type { CheckinReviewPair } from "../types";
import { playFeedbackTone, playSpeech } from "../utils/audio";

type MiniGameMode = "memory" | "match" | "blitz";

interface Props {
  pairs: CheckinReviewPair[];
  onCompleted: (stars: number, bonusStars: number) => void;
  onBack: () => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Post-checkin reinforcement mini-game suite (Memory Flip with 5s preview,
 * Quick Match, and True/False Blitz) built from today's 6 review pairs (+2 stars).
 */
export function CheckinReviewGame({ pairs, onCompleted, onBack }: Props) {
  const [gameMode, setGameMode] = useState<MiniGameMode>(() => {
    const modes: MiniGameMode[] = ["memory", "match", "blitz"];
    return modes[Math.floor(Math.random() * modes.length)];
  });
  const [rewarded, setRewarded] = useState<{ bonus: number; stars: number } | null>(null);

  const finishGame = async () => {
    if (rewarded) return;
    try {
      const res = await api.claimCheckinReviewBonus();
      setRewarded({ bonus: res.bonus_stars, stars: res.stars });
      onCompleted(res.stars, res.bonus_stars);
    } catch {
      setRewarded({ bonus: 0, stars: 0 });
    }
  };

  // Mode 1: Memory Flip (with 5-second preview phase)
  const memoryCards = useMemo(() => {
    const cards = pairs.flatMap((p) => [
      {
        uid: `p-${p.id}`,
        pairId: p.id,
        text: p.prompt,
        side: "prompt" as const,
        ttsText: p.subject === "chinese" ? p.tts_text : undefined,
        ttsLang: p.tts_lang,
      },
      {
        uid: `a-${p.id}`,
        pairId: p.id,
        text: p.answer,
        side: "answer" as const,
        ttsText: p.tts_text,
        ttsLang: p.tts_lang,
      },
    ]);
    return shuffle(cards);
  }, [pairs]);
  const [previewSeconds, setPreviewSeconds] = useState(5);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matchedMem, setMatchedMem] = useState<number[]>([]);

  useEffect(() => {
    if (gameMode !== "memory") return;
    if (previewSeconds <= 0) return;
    const t = window.setTimeout(() => setPreviewSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [gameMode, previewSeconds]);

  const handleFlip = (idx: number) => {
    if (previewSeconds > 0) return;
    if (flipped.length >= 2 || flipped.includes(idx) || matchedMem.includes(memoryCards[idx].pairId)) return;
    const card = memoryCards[idx];
    if (card.ttsText && card.ttsLang) {
      void playSpeech(card.ttsText, card.ttsLang);
    }
    const next = [...flipped, idx];
    setFlipped(next);
    if (next.length === 2) {
      const [i1, i2] = next;
      const ok = memoryCards[i1].pairId === memoryCards[i2].pairId;
      playFeedbackTone(ok);
      if (ok) {
        const nextMatched = [...matchedMem, memoryCards[i1].pairId];
        setMatchedMem(nextMatched);
        setFlipped([]);
        if (nextMatched.length === pairs.length) {
          void finishGame();
        }
      } else {
        setTimeout(() => setFlipped([]), 700);
      }
    }
  };

  // Mode 2: Quick Match
  const leftItems = useMemo(() => pairs, [pairs]);
  const rightItems = useMemo(() => shuffle(pairs), [pairs]);
  const [selLeft, setSelLeft] = useState<number | null>(null);
  const [matchedQuick, setMatchedQuick] = useState<number[]>([]);

  const handlePickLeft = (item: CheckinReviewPair) => {
    setSelLeft(item.id);
    if (item.tts_text && item.tts_lang && item.subject === "chinese") {
      void playSpeech(item.tts_text, item.tts_lang);
    }
  };

  const handlePickRight = (item: CheckinReviewPair) => {
    if (selLeft === null || matchedQuick.includes(item.id)) return;
    if (item.tts_text && item.tts_lang) {
      void playSpeech(item.tts_text, item.tts_lang);
    }
    const ok = selLeft === item.id;
    playFeedbackTone(ok);
    if (ok) {
      const next = [...matchedQuick, item.id];
      setMatchedQuick(next);
      setSelLeft(null);
      if (next.length === pairs.length) {
        void finishGame();
      }
    } else {
      setSelLeft(null);
    }
  };

  // Mode 3: True/False Blitz (requires >= 5/6 correct to win)
  const blitzItems = useMemo(() => {
    return pairs.map((p, i) => {
      const isTrue = i % 2 === 0;
      const other = pairs[(i + 1) % pairs.length];
      return {
        prompt: p.prompt,
        shownAnswer: isTrue ? p.answer : other.answer,
        isTrue: isTrue || p.answer === other.answer,
        ttsText: p.tts_text,
        ttsLang: p.tts_lang,
      };
    });
  }, [pairs]);
  const [blitzIdx, setBlitzIdx] = useState(0);
  const [blitzCorrect, setBlitzCorrect] = useState(0);
  const [blitzFeedback, setBlitzFeedback] = useState<"ok" | "no" | null>(null);
  const [blitzFailed, setBlitzFailed] = useState(false);

  const handleBlitz = (choice: boolean) => {
    if (blitzFeedback || blitzFailed) return;
    const cur = blitzItems[blitzIdx];
    const ok = choice === cur.isTrue;
    const nextCorrect = blitzCorrect + (ok ? 1 : 0);
    setBlitzCorrect(nextCorrect);
    setBlitzFeedback(ok ? "ok" : "no");
    playFeedbackTone(ok);

    window.setTimeout(() => {
      setBlitzFeedback(null);
      if (blitzIdx + 1 >= blitzItems.length) {
        if (nextCorrect >= Math.max(1, blitzItems.length - 1)) {
          void finishGame();
        } else {
          setBlitzFailed(true);
        }
      } else {
        setBlitzIdx((i) => i + 1);
      }
    }, 650);
  };

  const resetBlitz = () => {
    setBlitzIdx(0);
    setBlitzCorrect(0);
    setBlitzFeedback(null);
    setBlitzFailed(false);
  };

  if (rewarded) {
    return (
      <div className="text-center py-6 space-y-4">
        <div className="text-6xl">🎮</div>
        <h3 className="text-2xl font-extrabold text-slate-800">今日知识巩固通关！</h3>
        <p className="text-base font-bold text-amber-600">
          {rewarded.bonus > 0 ? `额外获得 +${rewarded.bonus} ⭐ 加固奖励！` : "今日巩固奖励已领取过啦"}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-7 py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold shadow"
        >
          返回打卡主页
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-800">
          <Sparkles className="w-4 h-4 text-amber-500" />
          打卡巩固小游戏（通关再奖 +2 ⭐）
        </div>
        <div className="flex gap-1.5">
          {[
            { id: "memory" as const, label: "🃏 记忆翻牌" },
            { id: "match" as const, label: "🔗 极速连线" },
            { id: "blitz" as const, label: "⚡ 闪电判断" },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setGameMode(m.id);
                if (m.id === "memory") {
                  setPreviewSeconds(5);
                  setFlipped([]);
                  setMatchedMem([]);
                }
              }}
              className={`px-3 py-1 rounded-xl text-xs font-bold ${
                gameMode === m.id ? "bg-amber-400 text-slate-900" : "bg-slate-100 text-slate-600"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {gameMode === "memory" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold text-amber-900">
            {previewSeconds > 0 ? (
              <>
                <span>👀 先记住每张牌的位置（{previewSeconds} 秒后自动盖牌）</span>
                <button
                  type="button"
                  onClick={() => setPreviewSeconds(0)}
                  className="px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold text-xs"
                >
                  记住了，立即盖牌
                </button>
              </>
            ) : (
              <span>🃏 翻开两张匹配的题目与答案配对（已配 {matchedMem.length}/{pairs.length} 对）</span>
            )}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {memoryCards.map((card, idx) => {
              const isMatched = matchedMem.includes(card.pairId);
              const isOpen = previewSeconds > 0 || flipped.includes(idx) || isMatched;
              return (
                <button
                  key={card.uid}
                  type="button"
                  onClick={() => handleFlip(idx)}
                  className={`min-h-[78px] p-2 rounded-2xl font-extrabold text-xs sm:text-sm border-2 transition-all active:scale-95 flex flex-col items-center justify-center gap-1 ${
                    isMatched
                      ? "bg-emerald-100 border-emerald-400 text-emerald-800"
                      : isOpen
                        ? card.side === "prompt"
                          ? "bg-amber-50 border-amber-400 text-slate-800"
                          : "bg-sky-50 border-sky-400 text-sky-900"
                        : "bg-sky-500 border-sky-600 text-white"
                  }`}
                >
                  {isOpen ? (
                    <>
                      <span className="leading-snug">{card.text}</span>
                      {card.ttsText && <Volume2 className="w-3.5 h-3.5 opacity-60" />}
                    </>
                  ) : (
                    "❓"
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {gameMode === "match" && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            {leftItems.map((item) => {
              const done = matchedQuick.includes(item.id);
              const active = selLeft === item.id;
              return (
                <button
                  key={`l-${item.id}`}
                  type="button"
                  disabled={done}
                  onClick={() => handlePickLeft(item)}
                  className={`w-full p-3 rounded-2xl border-2 text-left font-bold text-xs sm:text-sm ${
                    done
                      ? "bg-emerald-100 border-emerald-400 text-emerald-700 opacity-60"
                      : active
                        ? "bg-amber-100 border-amber-500 text-slate-900"
                        : "bg-white border-slate-200 hover:border-sky-300"
                  }`}
                >
                  {item.prompt}
                </button>
              );
            })}
          </div>
          <div className="space-y-2">
            {rightItems.map((item) => {
              const done = matchedQuick.includes(item.id);
              return (
                <button
                  key={`r-${item.id}`}
                  type="button"
                  disabled={done || selLeft === null}
                  onClick={() => handlePickRight(item)}
                  className={`w-full p-3 rounded-2xl border-2 text-left font-bold text-xs sm:text-sm flex items-center justify-between gap-2 ${
                    done
                      ? "bg-emerald-100 border-emerald-400 text-emerald-700 opacity-60"
                      : "bg-sky-50 border-sky-200 hover:border-sky-400"
                  }`}
                >
                  <span>{item.answer}</span>
                  {item.tts_text && <Volume2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {gameMode === "blitz" && (
        blitzFailed ? (
          <div className="bg-rose-50 border-2 border-rose-200 rounded-3xl p-6 text-center space-y-4">
            <div className="text-4xl">💪</div>
            <div className="text-lg font-extrabold text-slate-800">
              答对 {blitzCorrect} / {blitzItems.length} 题（需答对 {Math.max(1, blitzItems.length - 1)} 题以上通关）
            </div>
            <button
              type="button"
              onClick={resetBlitz}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold shadow"
            >
              <RotateCcw className="w-4 h-4" />
              再试一次
            </button>
          </div>
        ) : blitzItems[blitzIdx] ? (
          <div className="bg-amber-50/70 border-2 border-amber-200 rounded-3xl p-6 text-center space-y-4">
            <div className="text-xs font-bold text-slate-500">
              第 {blitzIdx + 1} / {blitzItems.length} 题 · 已对 {blitzCorrect} 题
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-slate-800">
              {blitzItems[blitzIdx].prompt}
            </div>
            <div className="text-2xl font-black text-sky-700">⬇</div>
            <div className="flex items-center justify-center gap-2 text-lg sm:text-xl font-extrabold text-emerald-700 bg-white py-3 px-4 rounded-2xl border border-emerald-200">
              <span>{blitzItems[blitzIdx].shownAnswer}</span>
              {blitzItems[blitzIdx].ttsText && blitzItems[blitzIdx].ttsLang && (
                <button
                  type="button"
                  onClick={() => void playSpeech(blitzItems[blitzIdx].ttsText!, blitzItems[blitzIdx].ttsLang!)}
                  className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              )}
            </div>
            {blitzFeedback && (
              <div
                className={`py-1.5 rounded-xl font-extrabold text-sm ${
                  blitzFeedback === "ok" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                }`}
              >
                {blitzFeedback === "ok" ? "✓ 判断正确！" : "✕ 判断错啦！"}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={Boolean(blitzFeedback)}
                onClick={() => handleBlitz(true)}
                className="py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-lg active:scale-95 disabled:opacity-60"
              >
                ✓ 正确
              </button>
              <button
                type="button"
                disabled={Boolean(blitzFeedback)}
                onClick={() => handleBlitz(false)}
                className="py-3.5 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-lg active:scale-95 disabled:opacity-60"
              >
                ✕ 错误
              </button>
            </div>
          </div>
        ) : null
      )}
    </div>
  );
}
