import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Volume2 } from "lucide-react";
import { api } from "../../api";
import type { EnglishWord } from "../../types";
import { playFeedbackTone, playSpeech, playSpeechAndWait, preloadSpeech, stopSpeech } from "../../utils/audio";
import { splitWordToPhonicsChunks } from "../../utils/phonicsChunker";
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

interface SpellRound {
  target: EnglishWord;
  targetChunks: string[];
  chars: string[];
}

interface SpellTrack {
  status: QuestionTrackStatus;
  wrongAttempts: number;
  submitted: boolean;
}

interface Props {
  words: EnglishWord[];
  levelCode?: string;
  spellMode?: "phonics_chunk" | "letter";
  onStarsUpdated: (stars: number) => void;
}

const DISTRACTOR_LETTERS = ["a", "e", "i", "o", "u", "s", "t", "r", "n", "l", "m", "p"];
const DISTRACTOR_CHUNKS = ["sh", "ch", "th", "ee", "oo", "ar", "er", "ck", "a", "e", "i", "o"];

export function SpellBlocksGame({ words, levelCode = "K1", spellMode = "phonics_chunk", onStarsUpdated }: Props) {
  const [rounds, setRounds] = useState<SpellRound[]>([]);
  const [index, setIndex] = useState(0);
  const [trackMap, setTrackMap] = useState<Record<number, SpellTrack>>({});
  const [finished, setFinished] = useState(false);

  const [tiles, setTiles] = useState<{ char: string; used: boolean }[]>([]);
  const [answer, setAnswer] = useState<{ char: string; tileIdx: number }[]>([]);
  const [checking, setChecking] = useState<"ok" | "no" | null>(null);
  const activeRef = useRef(true);
  const navTokenRef = useRef(0);

  const initRounds = () => {
    navTokenRef.current += 1;
    stopSpeech();
    const simple = words.filter((w) => /^[a-zA-Z]{2,8}$/.test(w.word));
    const pool = shuffle(simple.length > 0 ? simple : words);
    const total = Math.min(10, pool.length);
    const addDistractors = levelCode === "K3" || levelCode === "G1" || levelCode === "G2";
    const built: SpellRound[] = pool.slice(0, total).map((target) => {
      const base =
        spellMode === "phonics_chunk"
          ? splitWordToPhonicsChunks(target.word)
          : target.word.split("");
      if (addDistractors) {
        const distractorPool = spellMode === "phonics_chunk" ? DISTRACTOR_CHUNKS : DISTRACTOR_LETTERS;
        const extras = shuffle(distractorPool.filter((c) => !base.includes(c.toLowerCase()))).slice(0, 2);
        return { target, targetChunks: base, chars: shuffle([...base, ...extras]) };
      }
      return { target, targetChunks: base, chars: shuffle(base) };
    });
    setRounds(built);
    setIndex(0);
    setTrackMap({});
    setFinished(false);
    setChecking(null);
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
  }, [words, spellMode]);

  const cur = rounds[index];
  const curTrack: SpellTrack = trackMap[index] || { status: "pending", wrongAttempts: 0, submitted: false };
  const isResolved = curTrack.status === "correct" || curTrack.status === "fixed";

  useEffect(() => {
    if (!cur || isResolved) return;
    void playSpeech(cur.target.word, "en");
  }, [cur]);

  useEffect(() => {
    if (!cur) return;
    void preloadSpeech(cur.target.word, "en");
    if (isResolved) {
      setTiles(cur.chars.map((char) => ({ char, used: true })));
      setAnswer(cur.targetChunks.map((char, i) => ({ char, tileIdx: i })));
      setChecking("ok");
    } else {
      setTiles(cur.chars.map((char) => ({ char, used: false })));
      setAnswer([]);
      setChecking(null);
    }
  }, [cur, isResolved]);

  const goToIndex = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= rounds.length) return;
    navTokenRef.current += 1;
    stopSpeech();
    setIndex(nextIdx);
  };

  const handlePickTile = async (tileIdx: number) => {
    if (!cur || isResolved || checking || tiles[tileIdx]?.used) return;
    const target = cur.target;
    const nextTiles = tiles.map((t, i) => (i === tileIdx ? { ...t, used: true } : t));
    const nextAns = [...answer, { char: tiles[tileIdx].char, tileIdx }];
    setTiles(nextTiles);
    setAnswer(nextAns);

    if (nextAns.length === cur.targetChunks.length) {
      const token = navTokenRef.current;
      const formed = nextAns.map((x) => x.char).join("");
      const ok = formed.toLowerCase() === target.word.toLowerCase();
      setChecking(ok ? "ok" : "no");
      playFeedbackTone(ok);

      const nextWrong = ok ? curTrack.wrongAttempts : curTrack.wrongAttempts + 1;
      const nextStatus: QuestionTrackStatus = ok ? (curTrack.wrongAttempts > 0 ? "fixed" : "correct") : "wrong";

      setTrackMap((prev) => ({
        ...prev,
        [index]: { status: nextStatus, wrongAttempts: nextWrong, submitted: true },
      }));

      const submitPromise = !curTrack.submitted
        ? (async () => {
            try {
              const res = await api.submitEnglish({
                level_code: target.level_code,
                item_key: `spell:${target.word}`,
                question_payload: {
                  mode: "spell_text",
                  prompt: target.word,
                  answer: target.word,
                  emoji: target.emoji,
                  chosen: formed,
                },
                is_correct: ok,
              });
              if (activeRef.current) onStarsUpdated(res.stars);
            } catch {
              // Ignore
            }
          })()
        : Promise.resolve();

      if (ok) {
        await playSpeechAndWait(target.word, "en");
        await submitPromise;
        if (!activeRef.current || navTokenRef.current !== token) return;
        await new Promise((r) => setTimeout(r, 350));
        if (!activeRef.current || navTokenRef.current !== token) return;
        if (index + 1 < rounds.length) {
          setIndex((i) => i + 1);
        } else {
          setFinished(true);
        }
      } else {
        await submitPromise;
        setTimeout(() => {
          if (!activeRef.current || navTokenRef.current !== token) return;
          setTiles(cur.chars.map((char) => ({ char, used: false })));
          setAnswer([]);
          setChecking(null);
        }, 900);
      }
    }
  };

  const handleUndo = () => {
    if (answer.length === 0 || checking || isResolved) return;
    const last = answer[answer.length - 1];
    setAnswer((prev) => prev.slice(0, -1));
    setTiles((prev) => prev.map((t, i) => (i === last.tileIdx ? { ...t, used: false } : t)));
  };

  if (rounds.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-8 text-center text-slate-500 font-bold">
        当前等级暂无可拼写的单词，请切换其他等级。
      </div>
    );
  }

  if (finished) {
    const score = Object.values(trackMap).filter((t) => t.status === "correct" || t.status === "fixed").length;
    return (
      <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-xl border-4 border-emerald-200 space-y-5">
        <div className="text-7xl">🔤</div>
        <h2 className="text-3xl font-extrabold text-slate-800">本轮拼词完成！</h2>
        <p className="text-xl text-slate-600">
          拼对 <span className="text-emerald-600 font-extrabold">{score}</span> / {rounds.length} 词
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
  const target = cur.target;
  const statuses: QuestionTrackStatus[] = rounds.map((_, i) => trackMap[i]?.status || "pending");

  return (
    <div className="w-full max-w-6xl flex flex-col items-center">
      <div className="w-full max-w-3xl">
        <QuizProgressDots
          total={rounds.length}
          currentIndex={index}
          statuses={statuses}
          onSelectIndex={goToIndex}
          accentColor="emerald"
        />
      </div>

      <div className="quiz-canvas border-emerald-100 pt-3 sm:pt-11 mt-1.5 sm:mt-3">
        <div className="quiz-canvas-heading flex flex-row items-center justify-between gap-2 bg-emerald-50 border-2 border-emerald-100 rounded-2xl p-2.5 sm:p-4">
          <div className="text-left min-w-0 flex-1">
            <div className="text-sm sm:text-lg font-extrabold text-slate-800">
              {spellMode === "phonics_chunk" ? "按音素拼词" : "按字母拼写"}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void playSpeech(target.word, "en")}
            className="flex items-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-6 sm:py-3 rounded-xl sm:rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-sm sm:text-base shadow active:scale-95 transition-all shrink-0"
          >
            <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>Listen</span>
          </button>
        </div>

        <QuizSections
          key={index}
          question={(
            <div className="flex flex-col items-center gap-3">
              <div className="text-7xl sm:text-8xl leading-none">{target.emoji}</div>
              {target.ipa && (
                <div className="text-sm sm:text-base font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-4 py-1 rounded-full">
                  {target.ipa}
                </div>
              )}

              <div className="flex flex-wrap justify-center gap-2.5 sm:gap-3 mt-2">
                {cur.targetChunks.map((_, i) => (
                  <div
                    key={i}
                    className={`min-w-[4rem] sm:min-w-[4.5rem] px-3.5 h-16 sm:h-18 rounded-2xl border-2 flex items-center justify-center text-2xl sm:text-3xl font-extrabold transition-all ${
                      checking === "ok"
                        ? "border-emerald-500 bg-emerald-500 text-white shadow-md scale-105"
                        : checking === "no"
                          ? "border-rose-400 bg-rose-50 text-rose-700"
                          : "border-emerald-300 bg-emerald-50/70 text-emerald-800"
                    }`}
                  >
                    {answer[i]?.char || ""}
                  </div>
                ))}
              </div>
            </div>
          )}
          answer={(
            <div className="flex flex-col items-center gap-4">
              <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
                {tiles.map((tile, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={tile.used || isResolved || Boolean(checking)}
                    onClick={() => void handlePickTile(idx)}
                    className={`min-w-[4rem] sm:min-w-[4.5rem] px-4 h-16 sm:h-18 rounded-2xl border-b-4 text-2xl sm:text-3xl font-extrabold shadow-md active:scale-95 transition-all ${
                      tile.used || isResolved
                        ? "bg-slate-100 border-transparent text-slate-300 shadow-none"
                        : "bg-amber-300 hover:bg-amber-400 border-amber-500 text-slate-900"
                    }`}
                  >
                    {tile.char}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={answer.length === 0 || isResolved || Boolean(checking)}
                  onClick={handleUndo}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 text-sm disabled:opacity-40 transition-colors"
                >
                  {spellMode === "phonics_chunk" ? "撤销一块" : "撤销一个字母"}
                </button>
                {checking && (
                  <span
                    className={`px-4 py-2 rounded-xl font-extrabold text-sm ${
                      checking === "ok" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {checking === "ok" ? `✓ Great! ${target.word}` : "✕ 再拼一次试试！"}
                  </span>
                )}
              </div>
            </div>
          )}
        />

        <div className="quiz-canvas-footer">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => goToIndex(index - 1)}
            className="flex items-center gap-1 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm disabled:opacity-40 active:scale-95"
          >
            <ChevronLeft className="w-4 h-4" />
            上一题
          </button>

          <span className="text-xs sm:text-sm font-bold text-slate-500">
            第 {index + 1} / {rounds.length} 题
          </span>

          {index + 1 < rounds.length ? (
            <button
              type="button"
              onClick={() => goToIndex(index + 1)}
              className="flex items-center gap-1 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs sm:text-sm active:scale-95"
            >
              下一题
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
    </div>
  );
}
