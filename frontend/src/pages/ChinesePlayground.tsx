import { useEffect, useRef, useState, type ReactNode } from "react";
import { Award, ChevronLeft, ChevronRight, Loader2, RotateCcw, Sparkles, Volume2 } from "lucide-react";
import { api } from "../api";
import type { BreadcrumbItem } from "../components/Breadcrumb";
import { ExamModal } from "../components/ExamModal";
import { FeedbackBubble } from "../components/FeedbackBubble";
import { LearningLayout } from "../components/LearningLayout";
import { LevelSidebarMenu } from "../components/LevelSidebarMenu";
import { QuizSections } from "../components/QuizSections";
import { QuizProgressDots, type QuestionTrackStatus } from "../components/QuizProgressDots";
import { StageMapView } from "../components/StageMapView";
import { ChineseLobby, type ChineseActivityType } from "../components/chinese/ChineseLobby";
import { PoemLibraryView } from "../components/chinese/PoemLibraryView";
import { useSpeech } from "../hooks/useSpeech";
import type { MathQuestion, PoemItem, SubjectAssessment, User } from "../types";
import { playFeedbackTone, playSpeechAndWait, preloadSpeech, stopSpeech } from "../utils/audio";
import { formatPoemLines } from "../utils/poem";

interface Props {
  user: User;
  onStarsUpdated: (stars: number) => void;
  onUserUpdated?: (patch: { stars: number; subject_levels: Record<string, string> }) => void;
  breadcrumbs: BreadcrumbItem[];
  subjectSidebar: ReactNode;
}

const LEVELS = [
  { code: "ALL", label: "全部", sub: "All" },
  { code: "K1", label: "K1", sub: "小班启蒙" },
  { code: "K2", label: "K2", sub: "中班启蒙" },
  { code: "K3", label: "K3", sub: "大班衔接" },
  { code: "G1", label: "G1", sub: "一年级" },
  { code: "G2", label: "G2", sub: "二年级" },
  { code: "G3", label: "G3", sub: "三年级" },
];

const ACTIVITY_TITLES: Record<ChineseActivityType, string> = {
  mixed: "综合闯关",
  pinyin: "拼音乐园",
  poetry_read: "155首古诗词库",
  poetry_quiz: "诗词游戏闯关",
  hanzi: "趣味识字",
};

function getSubModes(activity: ChineseActivityType, level: string) {
  const all = {
    pinyin: [
      { code: "pinyin_tone", level: "K1", title: "四声调小滑梯", desc: "一二三四声辨读", emoji: "🎢" },
      { code: "pinyin_final", level: "K1", title: "单韵母认读", desc: "a o e i u ü 听选", emoji: "🔤" },
      { code: "pinyin_initial", level: "K2", title: "23声母闯关", desc: "声母听音辨析", emoji: "🗣️" },
      { code: "pinyin_final", level: "K3", title: "复韵母与鼻韵母", desc: "ai ei ui 等认读", emoji: "🎶" },
      { code: "pinyin_blend", level: "G1", title: "拼读音节组合", desc: "看图听音拼读", emoji: "🧩" },
    ],
    poetry_quiz: [
      { code: "poetry_fill", level: "K1", title: "启蒙挖空背诗", desc: "补全诗句空缺字", emoji: "🏮" },
      { code: "poetry_next", level: "K2", title: "上下句接龙", desc: "由上句选出下句", emoji: "🔗" },
      { code: "poetry_fill", level: "K3", title: "古诗填空挑战", desc: "注音辅助背诵", emoji: "✍️" },
      { code: "poetry_next", level: "G1", title: "一年级诗词接龙", desc: "一年级课内必背", emoji: "📜" },
      { code: "poetry_fill", level: "G2", title: "二年级诗词填空", desc: "二年级课内必背", emoji: "🏆" },
      { code: "poetry_next", level: "G3", title: "三年级诗词接龙", desc: "古诗名句连贯背诵", emoji: "📜" },
    ],
    hanzi: [
      { code: "hanzi_pick", level: "K1", title: "象形基础字", desc: "日 月 水 火 山 石", emoji: "☀️" },
      { code: "hanzi_pick", level: "K2", title: "自然与动物字", desc: "草 树 鸟 鱼 虫 马", emoji: "🐦" },
      { code: "hanzi_pick", level: "K3", title: "天气与身体字", desc: "云 雨 风 雪 手 足", emoji: "☁️" },
      { code: "hanzi_pick", level: "G1", title: "四季与学习字", desc: "春 夏 秋 冬 书 笔", emoji: "🌸" },
      { code: "hanzi_pick", level: "G2", title: "生活动作识字", desc: "歌 画 桥 船 读 写", emoji: "🎨" },
      { code: "hanzi_pick", level: "G3", title: "三年级进阶识字", desc: "晨 霞 航 勇 诚 谦", emoji: "📚" },
      { code: "idiom_fill", level: "G3", title: "常用成语填空", desc: "寓言故事高频成语", emoji: "🏮" },
      { code: "antonym_match", level: "G2", title: "基础反义词", desc: "宽窄·深浅·冷暖", emoji: "⚖️" },
      { code: "antonym_match", level: "G3", title: "进阶反义词", desc: "勤劳·谦虚·勇敢", emoji: "🧭" },
    ],
    mixed: [
      { code: "mixed", level: "K1", title: "语文综合闯关", desc: "单韵母·声调·古诗", emoji: "🌱" },
      { code: "mixed", level: "K2", title: "语文综合闯关", desc: "声母·识字·接龙", emoji: "🌿" },
      { code: "mixed", level: "K3", title: "语文综合闯关", desc: "复韵母·识字·填空", emoji: "🌻" },
      { code: "mixed", level: "G1", title: "语文综合闯关", desc: "拼读·古诗·识字", emoji: "📖" },
      { code: "mixed", level: "G2", title: "语文综合闯关", desc: "识字·成语·古诗", emoji: "🏆" },
      { code: "mixed", level: "G3", title: "三年级综合闯关", desc: "成语·反义词·古诗", emoji: "🎓" },
    ],
  };
  if (activity === "poetry_read") return [];
  const list = all[activity] || all.mixed;
  return level === "ALL" ? list : list.filter((x) => x.level === level);
}

export function ChinesePlayground({ user, onStarsUpdated, onUserUpdated, breadcrumbs, subjectSidebar }: Props) {
  const defaultLevel = user.subject_levels.chinese || "K1";
  const [activeActivity, setActiveActivity] = useState<ChineseActivityType | null>(null);
  const [selectedLevel, setSelectedLevel] = useState("ALL");
  const [selectedMode, setSelectedMode] = useState("mixed");
  const [quizLevel, setQuizLevel] = useState(defaultLevel);
  const [inQuiz, setInQuiz] = useState(false);

  const [questions, setQuestions] = useState<MathQuestion[]>([]);
  const [quizTitle, setQuizTitle] = useState("");
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [trackMap, setTrackMap] = useState<
    Record<number, { status: QuestionTrackStatus; wrongAttempts: (number | string)[]; chosen: number | string | null; submitted: boolean }>
  >({});
  const [roundScore, setRoundScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const autoTimerRef = useRef<number | null>(null);
  const navTokenRef = useRef(0);

  const curTrack = trackMap[index] || { status: "pending" as QuestionTrackStatus, wrongAttempts: [], chosen: null, submitted: false };
  const isResolved = curTrack.status === "correct" || curTrack.status === "fixed";

  const [assess, setAssess] = useState<SubjectAssessment | null>(null);
  const [showExam, setShowExam] = useState(false);
  const [selectedPoem, setSelectedPoem] = useState<PoemItem | null>(null);
  const [activeStage, setActiveStage] = useState<{ levelCode: string; stageCode: string; title: string } | null>(null);
  const [stageResult, setStageResult] = useState<{ earned_stars: number; passed: boolean } | null>(null);
  const { loadingKey, speak } = useSpeech();

  useEffect(() => {
    void api.getAssessment().then((r) => setAssess(r.chinese)).catch(() => {});
  }, [user.stars]);

  useEffect(() => {
    if (!inQuiz || !questions.length) return;
    const cur = questions[index];
    const nxt = questions[index + 1];
    if (cur?.tts_text) void preloadSpeech(cur.tts_text, "zh");
    if (nxt?.tts_text) void preloadSpeech(nxt.tts_text, "zh");
  }, [inQuiz, index, questions]);

  const clearAutoTimer = () => {
    navTokenRef.current += 1;
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearAutoTimer();
      stopSpeech();
    };
  }, []);

  const currentCn = inQuiz && !finished ? questions[index] : undefined;
  const currentCnStatus = trackMap[index]?.status;
  useEffect(() => {
    if (!currentCn || currentCnStatus === "correct" || currentCnStatus === "fixed") return;
    if (currentCn.mode === "poetry_fill") return;
    stopSpeech();
    void speak("cn-prompt", currentCn.tts_text || currentCn.prompt, "zh", currentCn.audio_url);
  }, [inQuiz, finished, index, currentCn?.item_key]);

  const startQuiz = async (
    modeCode: string,
    targetLevel: string,
    title?: string,
    stageInfo?: { levelCode: string; stageCode: string; title: string }
  ) => {
    clearAutoTimer();
    setActiveStage(stageInfo || null);
    setStageResult(null);
    setSelectedMode(modeCode);
    setQuizLevel(targetLevel);
    setQuizTitle(title || (activeActivity ? ACTIVITY_TITLES[activeActivity] : "语文启蒙"));
    setInQuiz(true);
    setLoading(true);
    setFinished(false);
    setIndex(0);
    setRoundScore(0);
    setTrackMap({});
    try {
      if (stageInfo) {
        const res = await api.getStageQuestions("chinese", targetLevel, stageInfo.stageCode);
        setQuestions(res.questions || []);
      } else {
        const res = await api.getChineseQuestions(targetLevel, user.daily_limit || 10, modeCode);
        setQuestions(res.questions);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (finished && activeStage && questions.length > 0 && !stageResult) {
      void api
        .submitStageResult({
          subject: "chinese",
          level_code: activeStage.levelCode,
          stage_code: activeStage.stageCode,
          score: roundScore,
          total: questions.length,
        })
        .then((res) => {
          setStageResult({ earned_stars: res.earned_stars, passed: res.passed });
          onStarsUpdated(res.stars);
        })
        .catch(() => {});
    }
  }, [finished, activeStage, questions.length, roundScore, stageResult]);

  const handleAnswer = async (chosen: number | string) => {
    const current = questions[index];
    if (!current || isResolved) return;
    if (curTrack.wrongAttempts.some((w) => String(w) === String(chosen))) return;

    const isCorrect = String(chosen).trim() === String(current.answer);
    const nextWrong = isCorrect ? curTrack.wrongAttempts : [...curTrack.wrongAttempts, chosen];
    const nextStatus: QuestionTrackStatus = isCorrect ? (curTrack.wrongAttempts.length > 0 ? "fixed" : "correct") : "wrong";

    setTrackMap((prev) => ({
      ...prev,
      [index]: { status: nextStatus, wrongAttempts: nextWrong, chosen, submitted: true },
    }));
    playFeedbackTone(isCorrect);

    const replayText =
      current.mode === "poetry_next"
        ? `${current.poem_line ? `${current.poem_line} ` : ""}${chosen}`
        : current.mode.startsWith("pinyin") || current.mode === "hanzi_pick" || current.mode === "poetry_fill"
          ? current.tts_text
          : null;

    if (!curTrack.submitted) {
      if (isCorrect) setRoundScore((s) => s + 1);
      void api
        .submitChinese({
          level_code: current.level_code,
          item_key: current.item_key,
          question_payload: { ...current, chosen },
          is_correct: isCorrect,
        })
        .then((res) => onStarsUpdated(res.stars))
        .catch(() => {});
    }

    if (replayText) {
      clearAutoTimer();
      const token = navTokenRef.current;
      const targetIdx = index;
      await new Promise((r) => setTimeout(r, 150));
      if (navTokenRef.current !== token) return;
      await playSpeechAndWait(replayText, "zh", current.mode.startsWith("pinyin") ? current.audio_url : undefined);
      if (navTokenRef.current !== token) return;
      if (isCorrect) {
        autoTimerRef.current = window.setTimeout(() => {
          if (navTokenRef.current !== token) return;
          if (targetIdx + 1 >= questions.length) setFinished(true);
          else setIndex(targetIdx + 1);
        }, 350);
      }
      return;
    }

    if (isCorrect) {
      clearAutoTimer();
      const token = navTokenRef.current;
      const targetIdx = index;
      autoTimerRef.current = window.setTimeout(() => {
        if (navTokenRef.current !== token) return;
        if (targetIdx + 1 >= questions.length) setFinished(true);
        else setIndex(targetIdx + 1);
      }, 800);
    }
  };

  const activeCrumbs: BreadcrumbItem[] = !activeActivity
    ? breadcrumbs
    : activeActivity === "poetry_read"
      ? selectedPoem
        ? [
            ...breadcrumbs,
            { label: "155首古诗词库", onClick: () => setSelectedPoem(null) },
            { label: selectedPoem.title },
          ]
        : [...breadcrumbs, { label: "155首古诗词库" }]
      : !inQuiz
        ? [...breadcrumbs, { label: ACTIVITY_TITLES[activeActivity] }]
        : [
            ...breadcrumbs,
            { label: ACTIVITY_TITLES[activeActivity], onClick: () => setInQuiz(false) },
            { label: quizTitle || ACTIVITY_TITLES[activeActivity] },
          ];

  if (!activeActivity) {
    return (
      <LearningLayout sidebar={subjectSidebar} breadcrumbs={activeCrumbs}>
        <div className="space-y-4">
          {assess?.current_exam_ready && (
            <button
              onClick={() => setShowExam(true)}
              className="w-full p-4 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 text-slate-900 font-extrabold shadow-sm flex items-center justify-between active:scale-99"
            >
              <span className="flex items-center gap-2">
                <Award className="w-5 h-5" />
                语文 {assess.current_level} 练习已达标！点击参加升级考级（90 分晋级 +5⭐）
              </span>
              <span className="px-3 py-1 rounded-xl bg-white/80 text-xs">立即考级 →</span>
            </button>
          )}
          <ChineseLobby onSelectActivity={(act) => { setActiveActivity(act); setSelectedLevel("ALL"); }} />
        </div>
        {showExam && assess && (
          <ExamModal
            subject="chinese"
            levelCode={assess.current_level}
            onClose={() => setShowExam(false)}
            onCompleted={(res) => {
              onUserUpdated?.({ stars: res.stars, subject_levels: res.subject_levels });
              void api.getAssessment().then((r) => setAssess(r.chinese)).catch(() => {});
            }}
          />
        )}
      </LearningLayout>
    );
  }

  if (activeActivity === "poetry_read") {
    return (
      <PoemLibraryView
        breadcrumbs={activeCrumbs}
        selectedPoem={selectedPoem}
        onSelectPoem={setSelectedPoem}
      />
    );
  }

  if (inQuiz) {
    if (loading) {
      return (
        <LearningLayout breadcrumbs={activeCrumbs} alignBreadcrumbWithContent>
          <div className="p-8 text-center text-2xl font-bold text-rose-700">正在出题中...</div>
        </LearningLayout>
      );
    }
    if (finished) {
      return (
        <LearningLayout breadcrumbs={activeCrumbs} alignBreadcrumbWithContent>
          <div className="min-h-[calc(100vh-160px)] flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-xl border-4 border-rose-200 space-y-5">
              <div className="text-7xl">🏆</div>
              <h2 className="text-3xl font-extrabold text-slate-800">本轮挑战完成！</h2>
              <p className="text-xl text-slate-600">
                答对 <span className="text-rose-600 font-extrabold">{roundScore}</span> / {questions.length} 题
              </p>
              {activeStage && stageResult && (
                <div className="px-4 py-2.5 rounded-2xl bg-amber-100 text-amber-900 font-extrabold text-sm">
                  {stageResult.passed
                    ? `🎉 关卡过关！评定 ${"★".repeat(stageResult.earned_stars)}（全局星星奖励已发放）`
                    : "正确率未达 60%，再试一次即可解锁下一关！"}
                </div>
              )}
              <div className="flex gap-3 justify-center pt-2">
                <button
                  onClick={() => setInQuiz(false)}
                  className="px-5 py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold"
                >
                  换个玩法
                </button>
                <button
                  onClick={() => void startQuiz(selectedMode, quizLevel, quizTitle, activeStage || undefined)}
                  className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-rose-500 text-white font-extrabold shadow"
                >
                  <RotateCcw className="w-5 h-5" />
                  再来一轮
                </button>
              </div>
            </div>
          </div>
        </LearningLayout>
      );
    }

    const current = questions[index];
    if (!current) return <LearningLayout breadcrumbs={activeCrumbs} alignBreadcrumbWithContent />;

    return (
      <LearningLayout breadcrumbs={activeCrumbs} alignBreadcrumbWithContent>
        <div className="min-h-[calc(100vh-160px)] p-4 sm:p-6 bg-gradient-to-b from-rose-50/70 to-amber-50/50 flex flex-col items-center">
          <QuizProgressDots
            total={questions.length}
            currentIndex={index}
            statuses={questions.map((_, idx) => trackMap[idx]?.status || "pending")}
            onSelectIndex={(idx) => {
              clearAutoTimer();
              setIndex(idx);
            }}
            accentColor="rose"
          />

          <div className="quiz-canvas border-rose-100 pt-12 sm:pt-11 mt-3">
            {curTrack.status !== "pending" && (
              <FeedbackBubble
                key={`${index}-${curTrack.status}`}
                variant={curTrack.status}
                text={
                  curTrack.status === "correct"
                    ? "✓ 答对啦！+1 ⭐"
                    : curTrack.status === "fixed"
                      ? "✓ 订正成功！"
                      : "✕ 再想想，换一个试试！"
                }
              />
            )}

            <div className="quiz-canvas-heading flex flex-row items-center justify-between gap-2 bg-rose-50 border-2 border-rose-100 rounded-2xl p-2.5 sm:p-4">
              <div className="text-left min-w-0 flex-1">
                <div className="text-sm sm:text-lg font-extrabold text-slate-800 leading-snug">{current.prompt}</div>
              </div>
              <button
                type="button"
                disabled={loadingKey === "cn-prompt"}
                onClick={() => void speak("cn-prompt", current.tts_text || current.prompt, "zh", current.audio_url)}
                className="flex items-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-6 sm:py-3 rounded-xl sm:rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-sm sm:text-base shadow active:scale-95 disabled:opacity-70 shrink-0 transition-all"
              >
                {loadingKey === "cn-prompt" ? (
                  <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                ) : (
                  <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                )}
                <span>{loadingKey === "cn-prompt" ? "准备播放中..." : "朗读"}</span>
              </button>
            </div>

            <QuizSections

              key={index}
              question={(
                <>
                  {typeof current.tone_index === "number" && (
                    <div className="mb-3 flex items-center gap-3 bg-amber-50 border border-amber-200 px-4 py-2 rounded-2xl">
                      <svg width="72" height="28" viewBox="0 0 72 28" className="shrink-0">
                        {current.tone_index === 0 && <line x1="8" y1="8" x2="64" y2="8" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />}
                        {current.tone_index === 1 && <line x1="10" y1="22" x2="62" y2="6" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />}
                        {current.tone_index === 2 && <polyline points="8,12 36,24 64,8" fill="none" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
                        {current.tone_index === 3 && <line x1="10" y1="6" x2="62" y2="22" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />}
                      </svg>
                      <span className="text-xs font-extrabold text-amber-800">听声调走势</span>
                    </div>
                  )}

                  {current.poem_line && (
                    <div className="mb-5 px-6 py-4 rounded-2xl bg-amber-50 border-2 border-amber-200 text-center">
                      {current.poem_pinyin && <div className="text-xs font-bold text-rose-500 mb-1">{current.poem_pinyin}</div>}
                      <div className="text-2xl sm:text-3xl font-extrabold text-slate-800">{current.poem_line}</div>
                    </div>
                  )}

                  {current.pinyin_hint && (
                    <div className="mb-4 text-sm font-bold text-slate-500 flex items-center gap-1">
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      {current.pinyin_hint}
                    </div>
                  )}
                </>
              )}
              answer={(
                <>
                  {current.options && (
                    <div
                      className={
                        current.mode === "poetry_next"
                          ? "grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full max-w-2xl mt-2"
                          : "grid grid-cols-2 gap-4 w-full max-w-lg mt-2"
                      }
                    >
                      {current.options.map((opt) => {
                        const isAnswer = String(opt) === String(current.answer);
                        const isWrongTried = curTrack.wrongAttempts.some((w) => String(w) === String(opt));
                        let btnClass = "bg-rose-500 hover:bg-rose-600 text-white";
                        let badge: string | null = null;
                        if (isResolved && isAnswer) {
                          btnClass = "bg-emerald-500 text-white ring-4 ring-emerald-200";
                          badge = "✓";
                        } else if (isWrongTried) {
                          btnClass = "bg-rose-600 text-white ring-4 ring-rose-200 opacity-85";
                          badge = "✕";
                        } else if (isResolved) {
                          btnClass = "bg-rose-200 text-rose-900/50";
                        }
                        const isPoetryNext = current.mode === "poetry_next";
                        return (
                          <button
                            key={String(opt)}
                            disabled={isResolved || isWrongTried}
                            onClick={() => void handleAnswer(opt)}
                            className={
                              isPoetryNext
                                ? `relative h-full min-h-[5.25rem] py-3.5 px-4 rounded-2xl font-bold text-base sm:text-lg leading-relaxed shadow-sm active:scale-95 transition-all flex items-center justify-center text-center ${btnClass}`
                                : `py-5 px-4 rounded-2xl font-extrabold text-2xl sm:text-3xl shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 ${btnClass}`
                            }
                          >
                            <span className={isPoetryNext ? "whitespace-pre-line" : undefined}>
                              {isPoetryNext ? formatPoemLines(opt) : opt}
                            </span>
                            {badge && (
                              <span className={isPoetryNext ? "absolute top-2 right-3 text-base font-black" : "shrink-0"}>
                                {badge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            />

            <div className="quiz-canvas-footer">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => {
                  clearAutoTimer();
                  setIndex((i) => Math.max(0, i - 1));
                }}
                className="flex items-center gap-1 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm disabled:opacity-40 active:scale-95"
              >
                <ChevronLeft className="w-4 h-4" />
                上一题
              </button>
              <span className="text-xs font-extrabold text-slate-400">
                第 {index + 1} / {questions.length} 题
              </span>
              <button
                type="button"
                disabled={curTrack.status === "pending"}
                onClick={() => {
                  clearAutoTimer();
                  if (index + 1 >= questions.length) setFinished(true);
                  else setIndex((i) => i + 1);
                }}
                className="flex items-center gap-1 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold text-sm disabled:opacity-40 active:scale-95"
              >
                {index + 1 >= questions.length ? "查看结果" : "下一题"}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </LearningLayout>
    );
  }

  const subModes = getSubModes(activeActivity, selectedLevel);
  const levelSidebar = (
    <LevelSidebarMenu
      items={LEVELS}
      activeCode={selectedLevel}
      onSelect={setSelectedLevel}
      accent="rose"
    />
  );

  if (activeActivity === "mixed") {
    return (
      <LearningLayout sidebar={levelSidebar} mobileSplitSidebar breadcrumbs={activeCrumbs}>
        <StageMapView
          subject="chinese"
          selectedLevel={selectedLevel}
          userStars={user.stars}
          accentColor="rose"
          onStartStage={(lvl, stageCode, title) =>
            void startQuiz("mixed", lvl, title, { levelCode: lvl, stageCode, title })
          }
          onPlacementCompleted={(res) => {
            setSelectedLevel(res.assigned_level);
            onUserUpdated?.({ stars: user.stars, subject_levels: res.subject_levels });
          }}
        />
      </LearningLayout>
    );
  }

  return (
    <LearningLayout sidebar={levelSidebar} mobileSplitSidebar breadcrumbs={activeCrumbs}>
      {subModes.length === 0 ? (
        <div className="bg-white/95 rounded-3xl border-2 border-rose-100 p-8 text-center space-y-3 shadow-xs">
          <div className="text-4xl">📖</div>
          <p className="text-sm sm:text-base font-extrabold text-slate-700">
            该专题主要针对低年级启蒙，当前学段暂无专属条目
          </p>
          <button
            type="button"
            onClick={() => setSelectedLevel("ALL")}
            className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs sm:text-sm active:scale-95 transition-all"
          >
            查看全部学段
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,235px),1fr))] gap-2.5 sm:gap-3.5">
        {subModes.map((m, idx) => (
          <button
            key={`${m.code}-${m.level}-${idx}`}
            onClick={() => void startQuiz(m.code, m.level, m.title)}
            className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-xs hover:shadow-lg border-2 sm:border-3 border-rose-100 hover:border-rose-300 transition-all active:scale-95 text-left flex items-center gap-3"
          >
            <div className="w-11 h-11 rounded-xl bg-rose-50 flex items-center justify-center text-2xl shrink-0">
              {m.emoji}
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm lg:text-base font-extrabold text-slate-800 leading-snug truncate">
                  {m.title}
                </h3>
                <span className="text-[10px] sm:text-[11px] font-extrabold px-1.5 sm:px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 shrink-0">
                  {m.level}
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">{m.desc}</p>
            </div>
          </button>
        ))}
        </div>
      )}
    </LearningLayout>
  );
}
