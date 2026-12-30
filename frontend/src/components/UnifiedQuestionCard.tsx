import { useEffect } from "react";
import { Volume2 } from "lucide-react";
import type { MathQuestion } from "../types";
import { playSpeech, stopSpeech } from "../utils/audio";
import { formatPoemLines } from "../utils/poem";
import { QuizSections } from "./QuizSections";
import { ArithmeticQuiz, isArithMode } from "./math/ArithmeticQuiz";
import { hasK123OwnAnswer, isK123Mode, K123Games } from "./math/K123Games";
import { hasThinkingOwnAnswer, ThinkingInteractiveGames } from "./math/ThinkingInteractiveGames";

export type UnifiedQuestion = MathQuestion & {
  subject?: "math" | "english" | "chinese" | string;
  options?: (number | string | { word: string; emoji: string; meaning_zh?: string })[];
};

interface Props {
  question: UnifiedQuestion;
  questionKey: string | number;
  feedback: "correct" | "wrong" | null;
  selectedOption: number | string | null;
  onAnswer: (chosen: number | string) => void;
}

const LISTEN_HINT_MODES = new Set([
  "pinyin_final", "pinyin_initial", "pinyin_tone", "pinyin_blend", "hanzi_pick",
]);

/**
 * Shared single-question renderer reused by Daily Check-in and Placement Quiz
 * so all interactive math/Chinese/English components behave identically to normal practice.
 */
export function UnifiedQuestionCard({
  question,
  questionKey,
  feedback,
  selectedOption,
  onAnswer,
}: Props) {
  useEffect(() => {
    stopSpeech();
    if (question.subject === "english" && question.prompt) {
      void playSpeech(question.prompt, "en");
    } else if (question.tts_text && LISTEN_HINT_MODES.has(question.mode)) {
      void playSpeech(question.tts_text, "zh", question.audio_url);
    } else if (
      question.subject === "math" &&
      question.prompt &&
      (!isArithMode(question.mode) || Boolean(question.split_hint) || question.mode === "div_share")
    ) {
      void playSpeech(question.prompt, "zh");
    }
    return () => stopSpeech();
  }, [questionKey, question.subject, question.mode, question.prompt, question.tts_text, question.audio_url, question.split_hint]);

  if (question.subject === "english") {
    const engOpts = (question.options || []) as { word: string; emoji: string; meaning_zh?: string }[];
    return (
      <div className="w-full flex flex-col flex-1 min-h-0">
        <div className="quiz-canvas-heading flex flex-row items-center justify-between gap-2 bg-emerald-50 border-2 border-emerald-100 rounded-2xl p-2.5 sm:p-4">
          <div className="text-sm sm:text-lg font-extrabold text-slate-800">听音选词</div>
          <button
            type="button"
            onClick={() => void playSpeech(question.prompt, "en")}
            className="flex items-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-6 sm:py-2.5 rounded-xl sm:rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-sm sm:text-base shadow active:scale-95 transition-all shrink-0"
          >
            <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
            Listen
          </button>
        </div>
        <QuizSections
          key={questionKey}
          question={(
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 w-full max-w-3xl mx-auto">
              {engOpts.map((opt) => {
                const isAns = opt.word === String(question.answer);
                const isSel = selectedOption === opt.word;
                let cls = "bg-white hover:bg-emerald-50 border-emerald-200 border-b-emerald-300 shadow-sm";
                let badge: string | null = null;
                if (feedback !== null) {
                  if (isAns) {
                    cls = "bg-emerald-100 border-emerald-500 ring-4 ring-emerald-200";
                    badge = "✓";
                  } else if (isSel) {
                    cls = "bg-rose-100 border-rose-500 ring-4 ring-rose-200";
                    badge = "✕";
                  } else {
                    cls = "bg-slate-50 border-slate-200 opacity-60";
                  }
                }
                return (
                  <button
                    key={opt.word}
                    type="button"
                    disabled={feedback !== null}
                    onClick={() => onAnswer(opt.word)}
                    className={`relative p-3 sm:p-5 rounded-2xl border-2 border-b-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-2 sm:gap-3.5 active:scale-95 transition-all ${cls}`}
                  >
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-emerald-50 flex items-center justify-center text-3xl sm:text-4xl shrink-0">
                      {opt.emoji}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-extrabold text-slate-800 text-base sm:text-lg truncate">{opt.word}</div>
                      {opt.meaning_zh && <div className="text-xs text-slate-500 mt-0.5 truncate">{opt.meaning_zh}</div>}
                    </div>
                    {badge && (
                      <span
                        className={`absolute top-2 right-2.5 sm:static font-extrabold text-lg sm:text-xl shrink-0 ${
                          badge === "✓" ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        />
      </div>
    );
  }

  const isArith = isArithMode(question.mode);
  if (isArith) {
    return (
      <div className="w-full flex flex-col flex-1 min-h-0">
        <div className="quiz-canvas-heading flex flex-row items-center justify-between gap-2 bg-sky-50 border-2 border-sky-100 rounded-2xl p-2.5 sm:p-4">
          <div className="text-left min-w-0 flex-1">
            <div className="text-sm sm:text-lg font-extrabold text-slate-800 leading-snug">
              {question.split_hint || question.mode === "div_share" ? question.prompt : "算出正确答案"}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void playSpeech(question.prompt, "zh")}
            className="flex items-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-6 sm:py-2.5 rounded-xl sm:rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-sm sm:text-base shadow active:scale-95 transition-all shrink-0"
          >
            <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
            朗读
          </button>
        </div>
        <ArithmeticQuiz
          key={questionKey}
          question={question}
          useKeypad={false}
          feedback={feedback}
          selectedOption={selectedOption}
          onAnswer={onAnswer}
        />
      </div>
    );
  }

  const isThinking = Boolean(question.thinking_kind);
  const isK123 = isK123Mode(question.mode);
  const opts = (question.options || []) as (string | number)[];
  const isPoetryNext = question.mode === "poetry_next";
  const isListenHint = Boolean(question.tts_text) && LISTEN_HINT_MODES.has(question.mode);

  return (
    <QuizSections
      key={questionKey}
      question={(
        <>
          {isListenHint ? (
            <div className="w-full max-w-xl flex flex-col sm:flex-row items-center justify-between gap-3 bg-rose-50 border-2 border-rose-100 rounded-2xl px-4 py-3 mb-4">
              <div className="text-sm sm:text-base font-bold text-slate-700 text-center sm:text-left">
                {question.prompt}
              </div>
              <button
                type="button"
                onClick={() => void playSpeech(question.tts_text || question.prompt, "zh", question.audio_url)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-sm shadow active:scale-95 transition-all shrink-0"
              >
                <Volume2 className="w-4 h-4" />
                朗读
              </button>
            </div>
          ) : (
            <>
              {question.tts_text && (
                <button
                  type="button"
                  onClick={() => void playSpeech(question.tts_text || question.prompt, "zh", question.audio_url)}
                  className="flex items-center gap-2 px-5 py-2 rounded-full bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold text-sm mb-3 active:scale-95"
                >
                  <Volume2 className="w-4 h-4" />
                  朗读
                </button>
              )}
              <div className="text-lg sm:text-2xl font-extrabold text-slate-800 mb-3 text-center px-3">
                {question.prompt}
              </div>
            </>
          )}

          {question.poem_line && (
            <div className="px-5 py-3 rounded-2xl bg-amber-50 border-2 border-amber-200 text-xl font-extrabold text-slate-800 mb-4 text-center">
              {question.poem_line}
            </div>
          )}

          {isThinking && (
            <ThinkingInteractiveGames
              key={questionKey}
              question={question}
              feedback={feedback}
              selectedOption={selectedOption}
              onAnswer={onAnswer}
            />
          )}

          {isK123 && (
            <K123Games
              key={questionKey}
              question={question}
              feedback={feedback}
              selectedOption={selectedOption}
              onAnswer={onAnswer}
            />
          )}
        </>
      )}
      answer={(
        opts.length > 0 && !hasK123OwnAnswer(question) && !hasThinkingOwnAnswer(question) && (
          <div
            className={
              opts.length === 3
                ? "grid grid-cols-3 gap-3.5 w-full max-w-2xl mt-2"
                : isPoetryNext
                  ? "grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full max-w-2xl mt-2"
                  : "grid grid-cols-2 gap-4 w-full max-w-2xl mt-2"
            }
          >
            {opts.map((opt) => {
              const isAns = String(opt) === String(question.answer);
              const isSel = selectedOption !== null && String(selectedOption) === String(opt);
              let cls = "bg-sky-50 hover:bg-sky-100 border-2 border-sky-200 text-slate-800";
              let badge: string | null = null;
              if (feedback !== null) {
                if (isAns) {
                  cls = "bg-emerald-100 border-2 border-emerald-500 ring-4 ring-emerald-200 text-emerald-900";
                  badge = "✓";
                } else if (isSel) {
                  cls = "bg-rose-100 border-2 border-rose-500 ring-4 ring-rose-200 text-rose-900";
                  badge = "✕";
                } else {
                  cls = "bg-slate-50 border-2 border-slate-200 text-slate-400 opacity-60";
                }
              }

              return (
                <button
                  key={String(opt)}
                  type="button"
                  disabled={feedback !== null}
                  onClick={() => onAnswer(opt)}
                  className={
                    isPoetryNext
                      ? `relative h-full min-h-[5rem] py-3 px-3 rounded-2xl font-bold text-base leading-relaxed active:scale-95 flex items-center justify-center text-center ${cls}`
                      : `py-3.5 px-3 rounded-2xl font-extrabold text-lg active:scale-95 flex items-center justify-center gap-2 ${cls}`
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
        )
      )}
    />
  );
}
