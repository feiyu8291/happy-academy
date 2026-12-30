import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, HelpCircle, RotateCcw, Volume2 } from "lucide-react";
import { api } from "../../api";
import type { EnglishScenario, ScenarioOption } from "../../types";
import { playFeedbackTone, playSpeech, playSpeechAndWait, preloadSpeech, stopSpeech } from "../../utils/audio";
import { QuizSections } from "../QuizSections";
import { QuizProgressDots, type QuestionTrackStatus } from "../QuizProgressDots";

export function englishTitle(title: string): string {
  const cleaned = title.replace(/[\u4e00-\u9fff]+\s*/g, "").replace(/\s{2,}/g, " ").trim();
  return cleaned || title;
}

interface TurnTrack {
  status: QuestionTrackStatus;
  wrongIdxs: number[];
  chosenIdx: number | null;
  submitted: boolean;
}

interface Props {
  scenario: EnglishScenario;
  onExitToLobby: () => void;
  onExit: () => void;
  onStarsUpdated: (stars: number) => void;
}

export function DialoguePlayer({ scenario, onExit, onStarsUpdated }: Props) {
  const [turnIndex, setTurnIndex] = useState(0);
  const [trackMap, setTrackMap] = useState<Record<number, TurnTrack>>({});
  const [finished, setFinished] = useState(false);
  const [showZh, setShowZh] = useState(false);
  const [listening, setListening] = useState(false);
  const [busyOption, setBusyOption] = useState(false);
  const activeRef = useRef(true);
  const navTokenRef = useRef(0);

  const turn = scenario.turns[turnIndex];
  const curTrack: TurnTrack = trackMap[turnIndex] || {
    status: "pending",
    wrongIdxs: [],
    chosenIdx: null,
    submitted: false,
  };
  const isResolved = curTrack.status === "correct" || curTrack.status === "fixed";

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
      navTokenRef.current += 1;
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    setTurnIndex(0);
    setTrackMap({});
    setFinished(false);
    setShowZh(false);
    setBusyOption(false);
    navTokenRef.current += 1;
  }, [scenario.id]);

  useEffect(() => {
    if (!turn) return;
    void preloadSpeech(turn.prompt, "en");
    turn.options.forEach((opt) => {
      void preloadSpeech(opt.text, "en");
    });
    void playSpeech(turn.prompt, "en");
  }, [turn]);

  const goToTurn = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= scenario.turns.length) return;
    navTokenRef.current += 1;
    setBusyOption(false);
    setShowZh(false);
    stopSpeech();
    setTurnIndex(nextIdx);
  };

  const restartScenario = () => {
    navTokenRef.current += 1;
    setTurnIndex(0);
    setTrackMap({});
    setFinished(false);
    setShowZh(false);
    setBusyOption(false);
    stopSpeech();
  };

  const handleListen = async () => {
    if (!turn || listening) return;
    setListening(true);
    try {
      await playSpeech(turn.prompt, "en");
    } finally {
      setTimeout(() => {
        if (activeRef.current) setListening(false);
      }, 400);
    }
  };

  const handleSelectOption = async (opt: ScenarioOption, idx: number) => {
    if (!turn || isResolved || busyOption || curTrack.wrongIdxs.includes(idx)) return;
    setBusyOption(true);
    const token = navTokenRef.current;

    const nextWrong = opt.is_correct ? curTrack.wrongIdxs : [...curTrack.wrongIdxs, idx];
    const nextStatus: QuestionTrackStatus = opt.is_correct
      ? curTrack.wrongIdxs.length > 0
        ? "fixed"
        : "correct"
      : "wrong";

    setTrackMap((prev) => ({
      ...prev,
      [turnIndex]: {
        status: nextStatus,
        wrongIdxs: nextWrong,
        chosenIdx: idx,
        submitted: true,
      },
    }));
    playFeedbackTone(opt.is_correct);

    const submitPromise = !curTrack.submitted
      ? (async () => {
          try {
            const correctOpt = turn.options.find((o) => o.is_correct);
            const res = await api.submitEnglish({
              level_code: scenario.level_code,
              item_key: `scenario:${scenario.id}:turn:${turnIndex}`,
              question_payload: {
                mode: "dialogue_turn",
                prompt: turn.prompt,
                answer: correctOpt?.text || "",
                options: turn.options.map((o) => ({ text: o.text, emoji: o.emoji, is_correct: o.is_correct })),
                chosen: opt.text,
              },
              is_correct: opt.is_correct,
            });
            if (activeRef.current) onStarsUpdated(res.stars);
          } catch {
            // Ignore
          }
        })()
      : Promise.resolve();

    await playSpeechAndWait(opt.text, "en");
    await submitPromise;
    if (!activeRef.current || navTokenRef.current !== token) return;

    setBusyOption(false);
    if (opt.is_correct) {
      await new Promise((r) => setTimeout(r, 350));
      if (!activeRef.current || navTokenRef.current !== token) return;
      setShowZh(false);
      if (turnIndex + 1 < scenario.turns.length) {
        setTurnIndex((t) => t + 1);
      } else {
        setFinished(true);
      }
    }
  };

  if (finished) {
    const score = Object.values(trackMap).filter((t) => t.status === "correct" || t.status === "fixed").length;
    return (
      <div className="min-h-[calc(100vh-104px)] p-4 flex items-center justify-center bg-gradient-to-b from-emerald-50 to-teal-50">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-xl border-4 border-emerald-200 space-y-5">
          <div className="text-7xl">{scenario.scene_emoji}</div>
          <h2 className="text-3xl font-extrabold text-slate-800">本场景对话完成！</h2>
          <p className="text-xl text-slate-600">
            完成 <span className="text-emerald-600 font-extrabold">{score}</span> / {scenario.turns.length} 轮对话
          </p>
          <div className="flex gap-3 justify-center pt-2">
            <button
              type="button"
              onClick={onExit}
              className="px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
            >
              返回场景列表
            </button>
            <button
              type="button"
              onClick={restartScenario}
              className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold shadow"
            >
              <RotateCcw className="w-5 h-5" />
              再练一遍
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!turn) return null;

  const statuses: QuestionTrackStatus[] = scenario.turns.map((_, i) => trackMap[i]?.status || "pending");
  const isDisabled = isResolved || busyOption;

  return (
    <div className="min-h-[calc(100vh-104px)] p-3 sm:p-5 bg-gradient-to-b from-emerald-50 to-teal-50 flex flex-col items-center">
      <div className="w-full max-w-3xl">
        <QuizProgressDots
          total={scenario.turns.length}
          currentIndex={turnIndex}
          statuses={statuses}
          onSelectIndex={(i) => goToTurn(i)}
          accentColor="emerald"
        />
      </div>

      <div className="quiz-canvas border-emerald-100 pt-3 sm:pt-11 mt-1.5 sm:mt-3">
        <div className="quiz-canvas-heading flex flex-row items-center justify-between gap-2 bg-emerald-50 border-2 border-emerald-100 rounded-2xl p-2.5 sm:p-4">
          <div className="hidden sm:block text-3xl shrink-0">{scenario.scene_emoji}</div>
          <div className="flex-1 min-w-0 text-left">
            <div className="text-sm sm:text-xl font-extrabold text-slate-800 leading-snug">{turn.prompt}</div>
            {showZh && <div className="text-slate-500 mt-0.5 text-xs sm:text-sm">{turn.prompt_zh}</div>}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              disabled={listening}
              onClick={() => void handleListen()}
              className={`flex items-center gap-1.5 px-3 sm:px-5 py-2 sm:py-3 rounded-xl sm:rounded-2xl font-bold text-xs sm:text-base shadow active:scale-95 transition-all ${
                listening ? "bg-emerald-400 text-white animate-pulse" : "bg-emerald-500 hover:bg-emerald-600 text-white"
              }`}
            >
              <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>{listening ? "Playing..." : "Listen"}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowZh((v) => !v)}
              title="查看/收起中文提示"
              className={`p-2 sm:p-2.5 rounded-xl border transition-all active:scale-95 ${
                showZh
                  ? "bg-amber-200 border-amber-300 text-amber-900"
                  : "bg-white border-emerald-200 text-slate-400 hover:text-slate-600"
              }`}
            >
              <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        <QuizSections
          key={turnIndex}
          question={(
            <div className="w-full max-w-3xl grid grid-cols-1 gap-2.5 sm:gap-3">
              {turn.options.map((opt, idx) => {
                const isWrongTried = curTrack.wrongIdxs.includes(idx);
                const isCorrectShown = isResolved && opt.is_correct;
                const chosenCls = isCorrectShown
                  ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200"
                  : isWrongTried
                    ? "border-rose-400 bg-rose-50 ring-2 ring-rose-200 opacity-85"
                    : "bg-white border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40";
                const rowDisabled = isDisabled || isWrongTried;
                return (
                  <div
                    key={idx}
                    role="button"
                    tabIndex={rowDisabled ? -1 : 0}
                    onClick={() => {
                      if (!rowDisabled) void handleSelectOption(opt, idx);
                    }}
                    onKeyDown={(e) => {
                      if (!rowDisabled && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        void handleSelectOption(opt, idx);
                      }
                    }}
                    className={`flex items-center gap-2.5 sm:gap-4 p-3 sm:p-4 rounded-2xl border-2 border-b-4 shadow-sm text-left transition-all ${
                      rowDisabled ? "cursor-default" : "cursor-pointer active:scale-99"
                    } ${chosenCls}`}
                  >
                    <span className="text-2xl sm:text-4xl shrink-0">{opt.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-base sm:text-xl font-bold text-slate-800 flex items-center gap-2 leading-snug">
                        <span>{opt.text}</span>
                        {isCorrectShown && <span className="text-emerald-600 text-base font-black shrink-0">✓</span>}
                        {isWrongTried && <span className="text-rose-500 text-base font-black shrink-0">✕</span>}
                      </div>
                      {showZh && <div className="text-xs sm:text-sm text-slate-500 mt-0.5">{opt.zh}</div>}
                    </div>
                    <button
                      type="button"
                      title="试听读音"
                      onClick={(e) => {
                        e.stopPropagation();
                        void playSpeech(opt.text, "en");
                      }}
                      className="flex items-center gap-1.5 px-3 sm:px-5 py-2 sm:py-3 rounded-xl sm:rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs sm:text-base shadow active:scale-95 transition-all shrink-0"
                    >
                      <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                      <span className="hidden sm:inline">Listen</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        />

        <div className="quiz-canvas-footer">
          <button
            type="button"
            disabled={turnIndex === 0}
            onClick={() => goToTurn(turnIndex - 1)}
            className="flex items-center gap-1 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm disabled:opacity-40 active:scale-95"
          >
            <ChevronLeft className="w-4 h-4" />
            上一题
          </button>

          <span className="text-xs sm:text-sm font-bold text-slate-500">
            第 {turnIndex + 1} / {scenario.turns.length} 题
          </span>

          {turnIndex + 1 < scenario.turns.length ? (
            <button
              type="button"
              onClick={() => goToTurn(turnIndex + 1)}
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
