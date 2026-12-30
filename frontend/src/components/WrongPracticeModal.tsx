import { useState } from "react";
import { Sparkles, Volume2, X } from "lucide-react";
import { api } from "../api";
import type { MathQuestion, WrongBookItem } from "../types";
import { playFeedbackTone, playSpeech } from "../utils/audio";
import { hasK123OwnAnswer, isK123Mode, K123Games } from "./math/K123Games";

interface Props {
  items: WrongBookItem[];
  onClose: () => void;
  onUpdated: (stars: number) => void;
}

export function WrongPracticeModal({ items, onClose, onUpdated }: Props) {
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [spellInput, setSpellInput] = useState("");
  const [finished, setFinished] = useState(false);

  const current = items[index];
  if (!current) return null;

  const payload = current.question_payload;
  const prompt = String(payload.prompt || current.item_key);
  const answer = String(payload.answer ?? "");
  const mode = String(payload.mode || "");

  const submitAnswer = async (chosen: number | string) => {
    if (feedback) return;
    const isCorrect = String(chosen).trim().toLowerCase() === answer.trim().toLowerCase();
    playFeedbackTone(isCorrect);

    const fn = current.subject === "math" ? api.submitMath : api.submitEnglish;
    const res = await fn({
      level_code: current.level_code,
      item_key: current.item_key,
      question_payload: { ...payload, chosen },
      is_correct: isCorrect,
    });
    onUpdated(res.stars);

    let msg = "";
    if (!isCorrect) {
      msg = `正确答案：${answer}（掌握进度已重置为 0/${current.target_streak}）`;
    } else if (res.mastered_item) {
      msg = `🎉 连续答对 ${res.target_streak} 次！已掌握并移出错题本！`;
    } else {
      msg = `答对啦！掌握进度 ${res.streak_correct} / ${res.target_streak} ⭐`;
    }
    setFeedback({ ok: isCorrect, msg });

    setTimeout(() => {
      setFeedback(null);
      setSpellInput("");
      if (index + 1 >= items.length) {
        setFinished(true);
      } else {
        setIndex((i) => i + 1);
      }
    }, 1300);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="quiz-modal-canvas bg-white rounded-3xl max-w-2xl w-full shadow-2xl relative flex flex-col overflow-hidden">
        <button onClick={onClose} className="absolute top-4 right-4 z-10 p-2 rounded-xl bg-slate-100 text-slate-600">
          <X className="w-5 h-5" />
        </button>

        {finished ? (
          <div className="quiz-scroll flex-1 text-center py-8 space-y-4">
            <div className="text-6xl">🎯</div>
            <h2 className="text-3xl font-extrabold text-slate-800">本轮错题巩固完成！</h2>
            <p className="text-slate-500">连续答对 3 次的错题已自动从错题本中移除。</p>
            <button onClick={onClose} className="px-8 py-3 rounded-2xl bg-sky-500 text-white font-bold text-lg">
              返回错题本
            </button>
          </div>
        ) : (
          <div key={index} className="quiz-scroll flex-1 flex flex-col items-center px-4 pt-16 pb-5 sm:px-6 [&>*]:shrink-0">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-extrabold mb-3">
              <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700">
                错题针对性学习 · {index + 1} / {items.length}
              </span>
              <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-800">
                当前掌握进度：{current.streak_correct} / {current.target_streak}
              </span>
            </div>

            {current.subject === "math" ? (
              <div className="w-full flex flex-col items-center">
                <div className="text-lg sm:text-2xl font-extrabold text-slate-800 mb-3 text-center">
                  {prompt}
                </div>
                {isK123Mode(mode) ? (
                  <>
                    <K123Games
                      key={index}
                      question={payload as unknown as MathQuestion}
                      feedback={feedback ? (feedback.ok ? "correct" : "wrong") : null}
                      onAnswer={(c) => void submitAnswer(c)}
                    />
                    {Array.isArray(payload.options) && !hasK123OwnAnswer({ mode }) && (
                      <div className="grid grid-cols-2 gap-3 w-full max-w-md">
                        {(payload.options as (string | number)[]).map((opt) => (
                          <button
                            key={String(opt)}
                            disabled={feedback !== null}
                            onClick={() => void submitAnswer(opt)}
                            className="py-3 rounded-2xl bg-sky-500 text-white font-extrabold text-xl active:scale-95"
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                ) : Array.isArray(payload.options) ? (
                  <div className="grid grid-cols-2 gap-3 w-full max-w-md mt-2">
                    {(payload.options as (string | number)[]).map((opt) => (
                      <button
                        key={String(opt)}
                        disabled={feedback !== null}
                        onClick={() => void submitAnswer(opt)}
                        className="py-3.5 rounded-2xl bg-sky-500 text-white font-extrabold text-2xl active:scale-95"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (spellInput.trim()) void submitAnswer(spellInput);
                    }}
                    className="flex gap-2 mt-2"
                  >
                    <input
                      value={spellInput}
                      onChange={(e) => setSpellInput(e.target.value)}
                      placeholder="输入答案"
                      className="px-4 py-2.5 rounded-xl border border-slate-300 text-lg font-bold text-center"
                      autoFocus
                    />
                    <button type="submit" className="px-5 py-2.5 rounded-xl bg-sky-500 text-white font-bold">
                      提交
                    </button>
                  </form>
                )}
              </div>
            ) : mode === "listen_pick" && Array.isArray(payload.options) ? (
              <div className="w-full flex flex-col items-center">
                <button
                  onClick={() => void playSpeech(prompt, "en")}
                  className="flex items-center gap-2 px-7 py-4 rounded-2xl bg-emerald-500 text-white font-extrabold text-xl shadow mb-5"
                >
                  <Volume2 className="w-6 h-6" />
                  Listen
                </button>
                <div className="grid grid-cols-2 gap-3 w-full">
                  {(payload.options as { word: string; emoji: string }[]).map((opt) => (
                    <button
                      key={opt.word}
                      disabled={feedback !== null}
                      onClick={() => void submitAnswer(opt.word)}
                      className="p-4 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border-2 border-emerald-200 flex flex-col items-center"
                    >
                      <span className="text-5xl mb-1">{opt.emoji}</span>
                      <span className="font-bold text-slate-700">{opt.word}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : mode === "dialogue_turn" && Array.isArray(payload.options) ? (
              <div className="w-full flex flex-col items-center">
                <div className="flex items-center gap-3 bg-emerald-50 rounded-2xl p-4 mb-4 w-full">
                  <div className="flex-1 text-lg sm:text-xl font-extrabold text-slate-800">{prompt}</div>
                  <button
                    onClick={() => void playSpeech(prompt, "en")}
                    className="px-4 py-2 rounded-xl bg-emerald-500 text-white font-bold flex items-center gap-1"
                  >
                    <Volume2 className="w-5 h-5" />
                    Listen
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2.5 w-full">
                  {(payload.options as { text: string; emoji: string }[]).map((opt) => (
                    <button
                      key={opt.text}
                      disabled={feedback !== null}
                      onClick={() => void submitAnswer(opt.text)}
                      className="flex items-center gap-3 p-3.5 rounded-2xl border-2 border-slate-200 hover:border-emerald-400 text-left"
                    >
                      <span className="text-3xl">{opt.emoji}</span>
                      <span className="font-bold text-slate-800">{opt.text}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="w-full flex flex-col items-center">
                <div className="text-5xl mb-2">{String(payload.emoji || "🔤")}</div>
                <button
                  onClick={() => void playSpeech(prompt, "en")}
                  className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-4 py-2 rounded-full font-bold mb-4"
                >
                  <Volume2 className="w-4 h-4" />
                  Listen
                </button>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (spellInput.trim()) void submitAnswer(spellInput);
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={spellInput}
                    onChange={(e) => setSpellInput(e.target.value)}
                    placeholder="拼出这个单词"
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-lg font-bold text-center"
                    autoFocus
                  />
                  <button type="submit" className="px-5 py-2.5 rounded-xl bg-emerald-500 text-white font-bold">
                    确定
                  </button>
                </form>
              </div>
            )}

            <div className="mt-4 min-h-[40px] flex items-center justify-center w-full">
              {feedback && (
                <div
                  className={`px-5 py-2 rounded-xl font-bold text-sm sm:text-base flex items-center gap-1.5 ${
                    feedback.ok ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                  }`}
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  {feedback.msg}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
