import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api";
import type { StageMapResponse } from "../types";
import { playFeedbackTone } from "../utils/audio";
import { LearningLayout } from "./LearningLayout";
import { QuizProgressDots, type QuestionTrackStatus } from "./QuizProgressDots";
import { UnifiedQuestionCard } from "./UnifiedQuestionCard";

const SUBJECT_LABELS: Record<"math" | "chinese" | "english", string> = {
  math: "数学乐园",
  chinese: "语文启蒙",
  english: "English House",
};

interface Props {
  subject: "math" | "chinese" | "english";
  onClose: () => void;
  onCompleted: (res: {
    assigned_level: string;
    skipped_levels: string[];
    subject_levels: Record<string, string>;
    stage_map: StageMapResponse;
  }) => void;
}

export function PlacementQuizModal({ subject, onClose, onCompleted }: Props) {
  const [questions, setQuestions] = useState<any[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<{ level_code: string; is_correct: boolean }[]>([]);
  const [statuses, setStatuses] = useState<QuestionTrackStatus[]>([]);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | string | null>(null);
  const [result, setResult] = useState<{
    assigned_level: string;
    skipped_levels: string[];
    subject_levels: Record<string, string>;
    stage_map: StageMapResponse;
  } | null>(null);

  useEffect(() => {
    void api.getPlacementQuiz(subject).then((res) => {
      const qs = res.questions || [];
      setQuestions(qs);
      setStatuses(qs.map(() => "pending"));
    });
  }, [subject]);

  const cur = questions[index];

  const handleAnswer = async (chosen: number | string) => {
    if (!cur || feedback) return;
    const ok = String(chosen).trim() === String(cur.answer).trim();
    setSelectedOption(chosen);
    setFeedback(ok ? "correct" : "wrong");
    playFeedbackTone(ok);

    setStatuses((prev) => prev.map((s, i) => (i === index ? (ok ? "correct" : "wrong") : s)));
    const nextAnswers = [...answers, { level_code: cur.level_code || "K1", is_correct: ok }];
    setAnswers(nextAnswers);

    const delayMs = cur.mode === "arith_compare" ? 1300 : 800;
    setTimeout(async () => {
      setFeedback(null);
      setSelectedOption(null);
      if (index + 1 < questions.length) {
        setIndex((i) => i + 1);
      } else {
        const res = await api.submitPlacementQuiz({ subject, answers: nextAnswers });
        setResult(res);
      }
    }, delayMs);
  };

  return (
    <div className="fixed top-14 inset-x-0 bottom-0 z-40 bg-gradient-to-b from-sky-50 to-indigo-50 overflow-y-auto flex flex-col">
      <LearningLayout
        breadcrumbs={[
          { label: "快乐学园", onClick: onClose },
          { label: SUBJECT_LABELS[subject], onClick: onClose },
          { label: "综合闯关", onClick: onClose },
          { label: "定级跳关" },
        ]}
        alignBreadcrumbWithContent
        stickyTopClass="top-0"
      >
        <div className="flex-1 flex flex-col items-center p-4 sm:p-6">
        {result ? (
          <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-xl border-4 border-amber-200 space-y-4 mt-8">
            <div className="text-6xl">🎯</div>
            <h3 className="text-2xl font-extrabold text-slate-800">
              定级完成！推荐等级：{result.assigned_level}
            </h3>
            <p className="text-sm text-slate-600">
              {result.skipped_levels.length > 0
                ? `已为你自动跳过 ${result.skipped_levels.join("、")} 关卡（仍可随时重玩拿满 3★）`
                : "已为你匹配从 K1 起步打牢基础"}
            </p>
            <button
              type="button"
              onClick={() => onCompleted(result)}
              className="px-8 py-3 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold shadow"
            >
              进入新关卡 →
            </button>
          </div>
        ) : questions.length === 0 ? (
          <div className="py-16 flex flex-col items-center gap-3 text-slate-500 font-bold">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
            正在生成梯度测评题...
          </div>
        ) : (
          <div className="w-full max-w-6xl flex flex-col items-center">
            <QuizProgressDots
              total={questions.length}
              currentIndex={index}
              statuses={statuses}
              accentColor="sky"
            />

            <div className="quiz-canvas border-sky-100 pt-12 sm:pt-11 mt-3">
              {feedback && (
                <div
                  className={`absolute top-3.5 right-4 px-3.5 py-1 rounded-full font-extrabold text-xs sm:text-sm border shadow-sm ${
                    feedback === "correct"
                      ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                      : "bg-rose-100 text-rose-700 border-rose-200"
                  }`}
                >
                  {feedback === "correct" ? "✓ 答对啦！" : `✕ 答案：${cur.answer}`}
                </div>
              )}

              <UnifiedQuestionCard
                question={cur}
                questionKey={index}
                feedback={feedback}
                selectedOption={selectedOption}
                onAnswer={(c) => void handleAnswer(c)}
              />
            </div>
          </div>
        )}
        </div>
      </LearningLayout>
    </div>
  );
}
