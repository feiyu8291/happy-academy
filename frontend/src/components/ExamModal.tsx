import { useEffect, useState } from "react";
import { Award, Volume2, X } from "lucide-react";
import { api } from "../api";
import { hasK123OwnAnswer, isK123Mode, K123Games } from "./math/K123Games";
import { ThinkingInteractiveGames } from "./math/ThinkingInteractiveGames";
import type { ExamPayload } from "../types";
import { playFeedbackTone, playSpeech } from "../utils/audio";
import { formatPoemLines } from "../utils/poem";

interface Props {
  subject: "math" | "english" | "chinese";
  levelCode: string;
  onClose: () => void;
  onCompleted: (result: { passed: boolean; new_level: string; stars: number; subject_levels: Record<string, string> }) => void;
}

export function ExamModal({ subject, levelCode, onClose, onCompleted }: Props) {
  const [exam, setExam] = useState<ExamPayload | null>(null);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | string | null>(null);
  const [result, setResult] = useState<{
    passed: boolean;
    score: number;
    total: number;
    new_level: string;
    stars: number;
  } | null>(null);

  useEffect(() => {
    void api.startExam(subject, levelCode).then(setExam);
  }, [subject, levelCode]);

  const handleAnswer = async (chosen: number | string) => {
    if (!exam || feedback !== null) return;
    const current = exam.questions[index];
    const ok = String(chosen).trim() === String(current.answer);
    const nextScore = ok ? score + 1 : score;
    setScore(nextScore);
    setSelectedOption(chosen);
    setFeedback(ok ? "correct" : "wrong");
    playFeedbackTone(ok);

    setTimeout(async () => {
      setFeedback(null);
      setSelectedOption(null);
      if (index + 1 >= exam.questions.length) {
        const res = await api.submitExam({
          subject,
          level_code: levelCode,
          score: nextScore,
          total: exam.total,
        });
        setResult(res);
        onCompleted(res);
      } else {
        setIndex((i) => i + 1);
      }
    }, 900);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="quiz-modal-canvas bg-white rounded-3xl max-w-2xl w-full shadow-2xl flex flex-col overflow-hidden">
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 sm:px-6 pt-4 pb-3 border-b border-slate-100">
          {exam && !result ? (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 text-amber-700 bg-amber-50 px-3.5 py-1 rounded-full text-xs sm:text-sm font-extrabold">
                <Award className="w-4 h-4" />
                {subject === "math" ? "数学" : subject === "english" ? "英语" : "语文"} {levelCode} 考级挑战 · {index + 1} /{" "}
                {exam.total}（{exam.pass_score} 分通过）
              </div>
              {feedback && (
                <div
                  className={`px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold border ${
                    feedback === "correct"
                      ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                      : "bg-rose-100 text-rose-700 border-rose-200"
                  }`}
                >
                  {feedback === "correct" ? "✓ 答对啦！" : `✕ 答案: ${exam.questions[index]?.answer}`}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-amber-700 font-extrabold text-base">
              <Award className="w-5 h-5" />
              {subject === "math" ? "数学" : subject === "english" ? "英语" : "语文"} {levelCode} 考级挑战
            </div>
          )}
          <button
            onClick={onClose}
            aria-label="关闭"
            className="shrink-0 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div key={index} className="quiz-scroll flex-1 p-5 sm:p-6">

        {!exam ? (
          <div className="py-12 text-center text-xl font-bold text-slate-600">正在生成考级试卷...</div>
        ) : result ? (
          <div className="text-center py-6 space-y-4">
            <div className="text-7xl">{result.passed ? "🏆" : "💪"}</div>
            <h2 className="text-3xl font-extrabold text-slate-800">
              {result.passed ? "恭喜考级通过！" : "差一点点就通过啦！"}
            </h2>
            <p className="text-xl text-slate-600">
              本次成绩：<span className="font-extrabold text-sky-600">{result.score}</span> / {result.total} 分
              （及格线 {exam.pass_score} 分）
            </p>
            {result.passed ? (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-amber-800 font-bold">
                等级已晋升至 <span className="text-xl">{result.new_level}</span> · 奖励 +5 颗星星 ⭐
              </div>
            ) : (
              <p className="text-sm text-slate-500">别灰心，再去练几题巩固一下，随时可以重新挑战！</p>
            )}
            <button
              onClick={onClose}
              className="px-8 py-3.5 rounded-2xl bg-sky-500 text-white font-extrabold text-lg shadow"
            >
              确定
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center">

            {(() => {
              const current = exam.questions[index];
              if (subject === "english") {
                const engOpts = (current.options || []) as { word: string; emoji: string }[];
                const isDialogue = current.mode === "dialogue_turn";
                const isSpell = current.mode === "spell_choice";
                const promptZh = (current as unknown as { prompt_zh?: string }).prompt_zh;
                return (
                  <div className="w-full flex flex-col items-center">
                    {isSpell && (
                      <div className="text-center mb-3">
                        <div className="text-5xl mb-1">{current.emoji}</div>
                        <div className="text-base font-extrabold text-slate-700">
                          选出正确的单词拼写：{promptZh}
                        </div>
                      </div>
                    )}
                    {isDialogue && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3 mb-4 text-center max-w-lg w-full">
                        <div className="text-xs font-bold text-emerald-700 mb-1">情景对话应答</div>
                        <div className="text-lg font-extrabold text-slate-800">{current.prompt}</div>
                        {promptZh && <div className="text-xs text-slate-500 mt-0.5">{promptZh}</div>}
                      </div>
                    )}
                    <button
                      onClick={() => void playSpeech(current.prompt, "en")}
                      className="flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-emerald-500 text-white font-extrabold text-lg shadow mb-5"
                    >
                      <Volume2 className="w-5 h-5" />
                      Listen
                    </button>
                    <div className={`grid ${isDialogue ? "grid-cols-1 gap-3 max-w-lg" : "grid-cols-2 gap-4"} w-full`}>
                      {engOpts.map((opt) => {
                        const isAnswer = String(opt.word) === String(current.answer);
                        const isSelected = selectedOption !== null && String(opt.word) === String(selectedOption);
                        let cardClass = "bg-emerald-50 hover:bg-emerald-100 border-emerald-200";
                        let badge: string | null = null;
                        if (feedback !== null) {
                          if (isAnswer) {
                            cardClass = "bg-emerald-100 border-emerald-500 ring-4 ring-emerald-200";
                            badge = "✓";
                          } else if (isSelected) {
                            cardClass = "bg-rose-100 border-rose-500 ring-4 ring-rose-200";
                            badge = "✕";
                          } else {
                            cardClass = "bg-slate-50 border-slate-200 opacity-60";
                          }
                        }
                        return (
                          <button
                            key={opt.word}
                            disabled={feedback !== null}
                            onClick={() => void handleAnswer(opt.word)}
                            className={`p-4 rounded-2xl border-2 flex ${
                              isDialogue ? "items-center gap-3 text-left" : "flex-col items-center"
                            } active:scale-95 relative transition-all ${cardClass}`}
                          >
                            {badge && (
                              <span
                                className={`absolute top-2.5 right-3 font-extrabold text-xl ${
                                  badge === "✓" ? "text-emerald-600" : "text-rose-600"
                                }`}
                              >
                                {badge}
                              </span>
                            )}
                            {opt.emoji && <span className={isDialogue ? "text-3xl" : "text-5xl mb-1"}>{opt.emoji}</span>}
                            <span className="font-bold text-slate-700">{opt.word}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              if (subject === "chinese") {
                const cnOpts = (current.options || []) as (string | number)[];
                return (
                  <div className="w-full flex flex-col items-center">
                    {current.tts_text && (
                      <button
                        onClick={() => void playSpeech(current.tts_text || current.prompt, "zh", current.audio_url)}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose-100 text-rose-800 font-bold text-base mb-3 active:scale-95"
                      >
                        <Volume2 className="w-5 h-5" />
                        听语音提示
                      </button>
                    )}
                    <div className="text-lg sm:text-xl font-extrabold text-slate-800 mb-3 text-center leading-snug px-4">
                      {current.prompt}
                    </div>
                    {current.poem_line && (
                      <div className="px-5 py-3 rounded-2xl bg-amber-50 border-2 border-amber-200 text-xl sm:text-2xl font-extrabold text-slate-800 mb-4 text-center">
                        {current.poem_line}
                      </div>
                    )}
                    <div
                      className={
                        current.mode === "poetry_next"
                          ? "grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl"
                          : "grid grid-cols-2 gap-3 w-full max-w-md"
                      }
                    >
                      {cnOpts.map((opt) => {
                        const isAnswer = String(opt) === String(current.answer);
                        const isSelected = selectedOption !== null && String(opt) === String(selectedOption);
                        let btnClass = "bg-rose-500 text-white";
                        let badge: string | null = null;
                        if (feedback !== null) {
                          if (isAnswer) {
                            btnClass = "bg-emerald-500 text-white ring-4 ring-emerald-200";
                            badge = "✓";
                          } else if (isSelected) {
                            btnClass = "bg-rose-600 text-white ring-4 ring-rose-200";
                            badge = "✕";
                          } else {
                            btnClass = "bg-rose-200 text-rose-900/50";
                          }
                        }
                        const isPoetryNext = current.mode === "poetry_next";
                        return (
                          <button
                            key={String(opt)}
                            disabled={feedback !== null}
                            onClick={() => void handleAnswer(opt)}
                            className={
                              isPoetryNext
                                ? `relative h-full min-h-[5rem] py-3 px-3 rounded-2xl font-bold text-base leading-relaxed active:scale-95 transition-all flex items-center justify-center text-center ${btnClass}`
                                : `py-3.5 px-3 rounded-2xl font-extrabold text-lg active:scale-95 transition-all flex items-center justify-center gap-2 ${btnClass}`
                            }
                          >
                            <span className={isPoetryNext ? "whitespace-pre-line" : undefined}>
                              {isPoetryNext ? formatPoemLines(opt) : opt}
                            </span>
                            {badge && (
                              <span className={isPoetryNext ? "absolute top-1.5 right-2.5 text-sm font-black" : undefined}>
                                {badge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              const isK123 = isK123Mode(current.mode);
              const isThinking = Boolean(current.thinking_kind);
              const renderMathOpt = (opt: number | string, pyClass: string, textClass: string) => {
                const isAnswer = String(opt) === String(current.answer);
                const isSelected = selectedOption !== null && String(opt) === String(selectedOption);
                let btnClass = "bg-sky-500 text-white";
                let badge: string | null = null;
                if (feedback !== null) {
                  if (isAnswer) {
                    btnClass = "bg-emerald-500 text-white ring-4 ring-emerald-200";
                    badge = "✓";
                  } else if (isSelected) {
                    btnClass = "bg-rose-500 text-white ring-4 ring-rose-200";
                    badge = "✕";
                  } else {
                    btnClass = "bg-sky-200 text-sky-900/50";
                  }
                }
                return (
                  <button
                    key={String(opt)}
                    disabled={feedback !== null}
                    onClick={() => void handleAnswer(opt)}
                    className={`${pyClass} rounded-2xl font-extrabold ${textClass} active:scale-95 transition-all flex items-center justify-center gap-2 ${btnClass}`}
                  >
                    <span>{opt}</span>
                    {badge && <span>{badge}</span>}
                  </button>
                );
              };

              return (
                <div className="w-full flex flex-col items-center">
                  <div className="text-lg sm:text-2xl font-extrabold text-slate-800 mb-3 text-center leading-snug px-4">
                    {current.prompt}
                  </div>
                  {isThinking ? (
                    <>
                      <ThinkingInteractiveGames
                        key={index}
                        question={current}
                        feedback={feedback}
                        selectedOption={selectedOption}
                        onAnswer={(c) => void handleAnswer(c)}
                      />
                      {current.options && (
                        <div className="grid grid-cols-2 gap-3 w-full max-w-md">
                          {(current.options as (number | string)[]).map((opt) => renderMathOpt(opt, "py-3", "text-lg"))}
                        </div>
                      )}
                    </>
                  ) : isK123 ? (
                    <>
                      <K123Games key={index} question={current} feedback={feedback} selectedOption={selectedOption} onAnswer={(c) => void handleAnswer(c)} />
                      {current.options && !hasK123OwnAnswer(current) && (
                        <div className="grid grid-cols-2 gap-3 w-full max-w-md">
                          {(current.options as (number | string)[]).map((opt) => renderMathOpt(opt, "py-3", "text-xl"))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 w-full max-w-md">
                      {(current.options as (number | string)[]).map((opt) => renderMathOpt(opt, "py-3.5", "text-2xl"))}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
