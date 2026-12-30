import type { ReactNode } from "react";

interface Props {
  question: ReactNode;
  answer?: ReactNode;
}

export function QuizSections({ question, answer }: Props) {
  return (
    <div
      className="quiz-scroll w-full flex-1 min-h-0"
      role="region"
      aria-label={answer ? "题目与作答区" : "题目内容"}
      tabIndex={0}
    >
      <div className="min-h-full w-full flex flex-col items-center justify-evenly gap-6 sm:gap-8 py-2">
        <div className="w-full flex flex-col items-center shrink-0">{question}</div>
        {answer && <div className="w-full flex flex-col items-center shrink-0">{answer}</div>}
      </div>
    </div>
  );
}
