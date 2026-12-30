import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Volume2 } from "lucide-react";
import { api } from "../../api";
import { playFeedbackTone, playSpeech, playSpeechAndWait, preloadSpeech, stopSpeech } from "../../utils/audio";
import { QuizSections } from "../QuizSections";
import { QuizProgressDots, type QuestionTrackStatus } from "../QuizProgressDots";

interface PhonicsItem {
  pattern: string;
  soundHint: string;
  word: string;
  ipa: string;
  emoji: string;
  meaning: string;
  speech: string;
}

const LETTER_PHONICS: PhonicsItem[] = [
  { pattern: "Aa", soundHint: "/æ/ 嘴巴张大", word: "apple", ipa: "/ˈæpl/", emoji: "🍎", meaning: "苹果", speech: "A, apple" },
  { pattern: "Bb", soundHint: "/b/ 双唇爆破", word: "bear", ipa: "/beə(r)/", emoji: "🐻", meaning: "小熊", speech: "B, bear" },
  { pattern: "Cc", soundHint: "/k/ 轻声咳出", word: "cat", ipa: "/kæt/", emoji: "🐱", meaning: "小猫", speech: "C, cat" },
  { pattern: "Dd", soundHint: "/d/ 舌尖弹起", word: "dog", ipa: "/dɒɡ/", emoji: "🐶", meaning: "小狗", speech: "D, dog" },
  { pattern: "Ee", soundHint: "/e/ 扁嘴短音", word: "egg", ipa: "/eɡ/", emoji: "🥚", meaning: "鸡蛋", speech: "E, egg" },
  { pattern: "Ff", soundHint: "/f/ 上牙咬唇", word: "fish", ipa: "/fɪʃ/", emoji: "🐟", meaning: "小鱼", speech: "F, fish" },
  { pattern: "Gg", soundHint: "/g/ 喉咙振动", word: "grape", ipa: "/ɡreɪp/", emoji: "🍇", meaning: "葡萄", speech: "G, grape" },
  { pattern: "Hh", soundHint: "/h/ 哈气送风", word: "hat", ipa: "/hæt/", emoji: "👒", meaning: "帽子", speech: "H, hat" },
  { pattern: "Ii", soundHint: "/ɪ/ 短促一笑", word: "ice cream", ipa: "/ˈaɪs kriːm/", emoji: "🍦", meaning: "冰淇淋", speech: "I, ice cream" },
  { pattern: "Jj", soundHint: "/dʒ/ 轻快翘舌", word: "juice", ipa: "/dʒuːs/", emoji: "🧃", meaning: "果汁", speech: "J, juice" },
  { pattern: "Kk", soundHint: "/k/ 清脆送气", word: "kite", ipa: "/kaɪt/", emoji: "🪁", meaning: "风筝", speech: "K, kite" },
  { pattern: "Ll", soundHint: "/l/ 舌尖抵龈", word: "lion", ipa: "/ˈlaɪən/", emoji: "🦁", meaning: "狮子", speech: "L, lion" },
  { pattern: "Mm", soundHint: "/m/ 闭唇鼻音", word: "milk", ipa: "/mɪlk/", emoji: "🥛", meaning: "牛奶", speech: "M, milk" },
  { pattern: "Nn", soundHint: "/n/ 舌抵鼻音", word: "nose", ipa: "/nəʊz/", emoji: "👃", meaning: "鼻子", speech: "N, nose" },
  { pattern: "Oo", soundHint: "/ɒ/ 圆唇短音", word: "orange", ipa: "/ˈɒrɪndʒ/", emoji: "🍊", meaning: "橙子", speech: "O, orange" },
  { pattern: "Pp", soundHint: "/p/ 吹灭蜡烛", word: "pig", ipa: "/pɪɡ/", emoji: "🐷", meaning: "小猪", speech: "P, pig" },
  { pattern: "Qq", soundHint: "/kw/ 阔口轻送", word: "queen", ipa: "/kwiːn/", emoji: "👑", meaning: "女王", speech: "Q, queen" },
  { pattern: "Rr", soundHint: "/r/ 卷舌柔音", word: "rabbit", ipa: "/ˈræbɪt/", emoji: "🐰", meaning: "小兔子", speech: "R, rabbit" },
  { pattern: "Ss", soundHint: "/s/ 小蛇嘶嘶", word: "sun", ipa: "/sʌn/", emoji: "☀️", meaning: "太阳", speech: "S, sun" },
  { pattern: "Tt", soundHint: "/t/ 轻弹舌尖", word: "tiger", ipa: "/ˈtaɪɡə(r)/", emoji: "🐯", meaning: "老虎", speech: "T, tiger" },
  { pattern: "Uu", soundHint: "/ʌ/ 开口短啊", word: "umbrella", ipa: "/ʌmˈbrelə/", emoji: "☂️", meaning: "雨伞", speech: "U, umbrella" },
  { pattern: "Vv", soundHint: "/v/ 上牙轻震", word: "violin", ipa: "/ˌvaɪəˈlɪn/", emoji: "🎻", meaning: "小提琴", speech: "V, violin" },
  { pattern: "Ww", soundHint: "/w/ 圆唇滑出", word: "water", ipa: "/ˈwɔːtə(r)/", emoji: "💧", meaning: "水", speech: "W, water" },
  { pattern: "Xx", soundHint: "/ks/ 轻吐科斯", word: "box", ipa: "/bɒks/", emoji: "📦", meaning: "盒子", speech: "X, box" },
  { pattern: "Yy", soundHint: "/j/ 舌面微抬", word: "yellow", ipa: "/ˈjeləʊ/", emoji: "🟡", meaning: "黄色", speech: "Y, yellow" },
  { pattern: "Zz", soundHint: "/z/ 蜜蜂嗡嗡", word: "zebra", ipa: "/ˈzebrə/", emoji: "🦓", meaning: "斑马", speech: "Z, zebra" },
];

const COMBO_PHONICS: PhonicsItem[] = [
  { pattern: "sh-", soundHint: "/ʃ/ 嘘~安静", word: "sheep", ipa: "/ʃiːp/", emoji: "🐑", meaning: "绵羊", speech: "sheep" },
  { pattern: "ch-", soundHint: "/tʃ/ 火车喷气", word: "chair", ipa: "/tʃeə(r)/", emoji: "🪑", meaning: "椅子", speech: "chair" },
  { pattern: "th-", soundHint: "/θ/ 轻咬舌尖", word: "three", ipa: "/θriː/", emoji: "3️⃣", meaning: "数字三", speech: "three" },
  { pattern: "-ee-", soundHint: "/iː/ 微笑长音", word: "tree", ipa: "/triː/", emoji: "🌳", meaning: "大树", speech: "tree" },
  { pattern: "-oo-", soundHint: "/ʊ/ 短乌音", word: "book", ipa: "/bʊk/", emoji: "📖", meaning: "书本", speech: "book" },
  { pattern: "-ar-", soundHint: "/ɑː/ 啊~长音", word: "car", ipa: "/kɑː(r)/", emoji: "🚗", meaning: "小汽车", speech: "car" },
  { pattern: "-ai-", soundHint: "/eɪ/ 字母A本音", word: "rain", ipa: "/reɪn/", emoji: "🌧️", meaning: "雨", speech: "rain" },
  { pattern: "-oa-", soundHint: "/əʊ/ 字母O本音", word: "boat", ipa: "/bəʊt/", emoji: "⛵", meaning: "小船", speech: "boat" },
  { pattern: "bl-", soundHint: "/bl/ 辅音连缀", word: "blue", ipa: "/bluː/", emoji: "🔵", meaning: "蓝色", speech: "blue" },
  { pattern: "cl-", soundHint: "/kl/ 辅音连缀", word: "clock", ipa: "/klɒk/", emoji: "⏰", meaning: "时钟", speech: "clock" },
  { pattern: "st-", soundHint: "/st/ 辅音连缀", word: "star", ipa: "/stɑː(r)/", emoji: "⭐", meaning: "星星", speech: "star" },
  { pattern: "-at", soundHint: "CVC押韵 -at", word: "cat", ipa: "/kæt/", emoji: "🐱", meaning: "小猫", speech: "cat" },
  { pattern: "-an", soundHint: "CVC押韵 -an", word: "banana", ipa: "/bəˈnɑːnə/", emoji: "🍌", meaning: "香蕉", speech: "banana" },
  { pattern: "-ig", soundHint: "CVC押韵 -ig", word: "big", ipa: "/bɪɡ/", emoji: "🐘", meaning: "大的", speech: "big" },
  { pattern: "-og", soundHint: "CVC押韵 -og", word: "frog", ipa: "/frɒɡ/", emoji: "🐸", meaning: "青蛙", speech: "frog" },
  { pattern: "-un", soundHint: "CVC押韵 -un", word: "sun", ipa: "/sʌn/", emoji: "☀️", meaning: "太阳", speech: "sun" },
  { pattern: "-ot", soundHint: "CVC押韵 -ot", word: "hot", ipa: "/hɒt/", emoji: "🥵", meaning: "热的", speech: "hot" },
  { pattern: "-ike", soundHint: "魔法E长音 i_e", word: "bike", ipa: "/baɪk/", emoji: "🚲", meaning: "自行车", speech: "bike" },
  { pattern: "-ake", soundHint: "魔法E长音 a_e", word: "cake", ipa: "/keɪk/", emoji: "🎂", meaning: "蛋糕", speech: "cake" },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface Round {
  target: PhonicsItem;
  options: PhonicsItem[];
}

interface Props {
  levelCode: string;
  onStarsUpdated: (stars: number) => void;
}

export function PhonicsGame({ levelCode, onStarsUpdated }: Props) {
  const [rounds, setRounds] = useState<Round[]>([]);
  const [index, setIndex] = useState(0);
  const [trackMap, setTrackMap] = useState<
    Record<number, { status: QuestionTrackStatus; wrongWords: string[]; submitted: boolean }>
  >({});
  const [finished, setFinished] = useState(false);
  const [busy, setBusy] = useState(false);
  const activeRef = useRef(true);
  const navTokenRef = useRef(0);

  const initRounds = () => {
    navTokenRef.current += 1;
    stopSpeech();
    const isUpper = levelCode === "K3" || levelCode === "G1" || levelCode === "G2";
    const pool = isUpper ? [...COMBO_PHONICS, ...LETTER_PHONICS.slice(0, 6)] : LETTER_PHONICS;
    const picked = shuffle(pool).slice(0, 10);
    const built: Round[] = picked.map((target) => {
      const others = shuffle(pool.filter((x) => x.word !== target.word)).slice(0, 3);
      return { target, options: shuffle([target, ...others]) };
    });
    setRounds(built);
    setIndex(0);
    setTrackMap({});
    setFinished(false);
    setBusy(false);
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
  }, [levelCode]);

  const cur = rounds[index];
  const curTrack = trackMap[index] || { status: "pending" as QuestionTrackStatus, wrongWords: [], submitted: false };
  const isResolved = curTrack.status === "correct" || curTrack.status === "fixed";

  useEffect(() => {
    if (!cur) return;
    void preloadSpeech(cur.target.speech, "en");
    if (!isResolved) {
      void playSpeech(cur.target.speech, "en");
    }
  }, [cur]);

  const goTo = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= rounds.length) return;
    navTokenRef.current += 1;
    setBusy(false);
    stopSpeech();
    setIndex(nextIdx);
  };

  const handleAnswer = async (opt: PhonicsItem) => {
    if (!cur || isResolved || busy || curTrack.wrongWords.includes(opt.word)) return;
    setBusy(true);
    const token = navTokenRef.current;
    const ok = opt.word === cur.target.word;
    const nextWrong = ok ? curTrack.wrongWords : [...curTrack.wrongWords, opt.word];
    const nextStatus: QuestionTrackStatus = ok ? (curTrack.wrongWords.length > 0 ? "fixed" : "correct") : "wrong";

    setTrackMap((prev) => ({
      ...prev,
      [index]: { status: nextStatus, wrongWords: nextWrong, submitted: true },
    }));
    playFeedbackTone(ok);

    const submitPromise = !curTrack.submitted
      ? (async () => {
          try {
            const res = await api.submitEnglish({
              level_code: levelCode === "ALL" ? "K1" : levelCode,
              item_key: `phonics:${cur.target.pattern}:${cur.target.word}`,
              question_payload: {
                mode: "phonics",
                prompt: cur.target.pattern,
                answer: cur.target.word,
                chosen: opt.word,
              },
              is_correct: ok,
            });
            if (activeRef.current) onStarsUpdated(res.stars);
          } catch {
            // Ignore
          }
        })()
      : Promise.resolve();

    await playSpeechAndWait(opt.speech, "en");
    await submitPromise;
    if (!activeRef.current || navTokenRef.current !== token) return;

    setBusy(false);
    if (ok) {
      await new Promise((r) => setTimeout(r, 350));
      if (!activeRef.current || navTokenRef.current !== token) return;
      if (index + 1 < rounds.length) setIndex((i) => i + 1);
      else setFinished(true);
    }
  };

  if (finished) {
    const score = Object.values(trackMap).filter((t) => t.status === "correct" || t.status === "fixed").length;
    return (
      <div className="bg-white rounded-3xl p-8 max-w-md w-full mx-auto text-center shadow-xl border-4 border-emerald-200 space-y-5">
        <div className="text-7xl">🔤</div>
        <h2 className="text-3xl font-extrabold text-slate-800">自然拼读完成！</h2>
        <p className="text-xl text-slate-600">
          答对 <span className="text-emerald-600 font-extrabold">{score}</span> / {rounds.length} 题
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

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col items-center">
      <div className="w-full max-w-3xl">
        <QuizProgressDots total={rounds.length} currentIndex={index} statuses={statuses} onSelectIndex={goTo} accentColor="emerald" />
      </div>

      <div className="quiz-canvas border-emerald-100 pt-3 sm:pt-11 mt-1.5 sm:mt-3">
        <div className="quiz-canvas-heading flex flex-row items-center justify-between gap-2 bg-emerald-50 border-2 border-emerald-100 rounded-2xl p-2.5 sm:p-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <div className="px-3 sm:px-4 py-1 sm:py-1.5 rounded-xl bg-amber-100 border-2 border-amber-300 text-xl sm:text-3xl font-black text-amber-900 shrink-0">
              {cur.target.pattern}
            </div>
            <div className="text-sm sm:text-lg font-extrabold text-slate-800 truncate">{cur.target.soundHint}</div>
          </div>

          <button
            type="button"
            onClick={() => void playSpeech(cur.target.speech, "en")}
            className="flex items-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-6 sm:py-3 rounded-xl sm:rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-sm sm:text-base shadow active:scale-95 transition-all shrink-0"
          >
            <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>Listen</span>
          </button>
        </div>

        <QuizSections
          key={index}
          question={(
            <div className="grid grid-cols-2 gap-2.5 sm:gap-5 w-full max-w-4xl mx-auto">
              {cur.options.map((opt) => {
                const isTarget = opt.word === cur.target.word;
                const isWrongTried = curTrack.wrongWords.includes(opt.word);
                let cls = "bg-white hover:bg-emerald-50 border-emerald-200 border-b-emerald-300 shadow-sm";
                let badge: string | null = null;
                if (isResolved && isTarget) {
                  cls = "bg-emerald-50 border-emerald-500 ring-4 ring-emerald-200";
                  badge = "✓";
                } else if (isWrongTried) {
                  cls = "bg-rose-50 border-rose-400 ring-2 ring-rose-200 opacity-85";
                  badge = "✕";
                } else if (isResolved) {
                  cls = "bg-slate-50 border-slate-200 opacity-60";
                }
                return (
                  <button
                    key={opt.word}
                    type="button"
                    disabled={isResolved || busy || isWrongTried}
                    onClick={() => void handleAnswer(opt)}
                    className={`relative p-3 sm:p-6 rounded-2xl border-2 border-b-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-2 sm:gap-4 active:scale-95 transition-all ${cls}`}
                  >
                    {badge && (
                      <span className={`absolute top-2 right-2.5 text-base sm:text-lg font-black ${isTarget ? "text-emerald-600" : "text-rose-500"}`}>
                        {badge}
                      </span>
                    )}
                    <div className="w-12 h-12 sm:w-20 sm:h-20 rounded-xl sm:rounded-2xl bg-emerald-50 flex items-center justify-center text-3xl sm:text-5xl shrink-0">
                      {opt.emoji}
                    </div>
                    <div className="min-w-0 w-full sm:flex-1 sm:pr-5">
                      <div className="text-base sm:text-2xl font-extrabold text-slate-800 leading-tight truncate">{opt.word}</div>
                      <div className="text-[11px] sm:text-sm font-mono font-bold text-slate-400 mt-0.5 sm:mt-1 truncate">{opt.ipa}</div>
                    </div>
                  </button>
                );
              })}
            </div>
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
            上一题
          </button>
          <span className="text-xs sm:text-sm font-bold text-slate-500">
            第 {index + 1} / {rounds.length} 题
          </span>
          {index + 1 < rounds.length ? (
            <button
              type="button"
              onClick={() => goTo(index + 1)}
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
