import { useEffect, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, Flame, Sparkles, Ticket, X } from "lucide-react";
import { api } from "../api";
import type { CheckinReviewPair, CheckinStatus, MathQuestion } from "../types";
import { playFeedbackTone } from "../utils/audio";
import { CheckinReviewGame } from "./CheckinReviewGame";
import { FeedbackBubble } from "./FeedbackBubble";
import { LearningLayout } from "./LearningLayout";
import { QuizProgressDots, type QuestionTrackStatus } from "./QuizProgressDots";
import { UnifiedQuestionCard } from "./UnifiedQuestionCard";

const LUNAR_FMT =
  typeof Intl !== "undefined"
    ? new Intl.DateTimeFormat("zh-CN-u-ca-chinese", { month: "short", day: "numeric" })
    : null;

const LUNAR_DAY_PREFIX = ["", "初", "十", "廿", "三"];
const LUNAR_DIGITS = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

function formatLunarDay(dayNum: number): string {
  if (dayNum === 10) return "初十";
  if (dayNum === 20) return "二十";
  if (dayNum === 30) return "三十";
  const tens = Math.floor(dayNum / 10);
  const ones = dayNum % 10;
  return `${LUNAR_DAY_PREFIX[tens] || ""}${LUNAR_DIGITS[ones] || ""}`;
}

const SOLAR_HOLIDAYS: Record<string, string> = {
  "1-1": "元旦",
  "3-12": "植树",
  "5-1": "劳动",
  "5-4": "青年",
  "6-1": "儿童",
  "9-10": "教师",
  "10-1": "国庆",
};

const LUNAR_HOLIDAYS: Record<string, string> = {
  "正月-1": "春节",
  "正月-15": "元宵",
  "五月-5": "端午",
  "七月-7": "七夕",
  "八月-15": "中秋",
  "九月-9": "重阳",
  "腊月-8": "腊八",
};

function getDaySubLabel(year: number, month0: number, day: number): { text: string; isHoliday: boolean } {
  const solarKey = `${month0 + 1}-${day}`;
  if (SOLAR_HOLIDAYS[solarKey]) {
    return { text: SOLAR_HOLIDAYS[solarKey], isHoliday: true };
  }
  if (!LUNAR_FMT) return { text: "", isHoliday: false };
  try {
    const dt = new Date(year, month0, day);
    const parts = LUNAR_FMT.formatToParts(dt);
    const lMonth = parts.find((p) => p.type === "month")?.value || "";
    const lDay = Number(parts.find((p) => p.type === "day")?.value || "0");
    const lKey = `${lMonth}-${lDay}`;
    if (LUNAR_HOLIDAYS[lKey]) return { text: LUNAR_HOLIDAYS[lKey], isHoliday: true };

    const tmr = new Date(year, month0, day + 1);
    const tParts = LUNAR_FMT.formatToParts(tmr);
    const tMonth = tParts.find((p) => p.type === "month")?.value || "";
    const tDay = Number(tParts.find((p) => p.type === "day")?.value || "0");
    if (tMonth === "正月" && tDay === 1) return { text: "除夕", isHoliday: true };

    if (lDay === 1) return { text: lMonth, isHoliday: false };
    return { text: formatLunarDay(lDay), isHoliday: false };
  } catch {
    return { text: "", isHoliday: false };
  }
}

interface Props {
  asPage?: boolean;
  onClose: () => void;
  onStarsUpdated: (stars: number) => void;
  onStatusChanged?: (status: CheckinStatus) => void;
}

type CheckinTask = MathQuestion & {
  subject: "math" | "english" | "chinese";
  options?: (number | string | { word: string; emoji: string })[];
};

export function CheckinModal({ asPage = false, onClose, onStarsUpdated, onStatusChanged }: Props) {
  const [status, setStatus] = useState<CheckinStatus | null>(null);
  const [mode, setMode] = useState<"progress" | "random">("progress");
  const [tasks, setTasks] = useState<CheckinTask[] | null>(null);
  const [index, setIndex] = useState(0);
  const [statuses, setStatuses] = useState<QuestionTrackStatus[]>([]);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | string | null>(null);
  const [answersMap, setAnswersMap] = useState<Record<number, { chosen: number | string; ok: boolean }>>({});
  const [doneResult, setDoneResult] = useState<{
    bonus_stars: number;
    earned_makeup_cards?: number;
    newly_unlocked: string[];
    stage_advances?: { subject: string; level_code: string; title: string; score: number; passed_now: boolean }[];
  } | null>(null);
  const [subjectCorrect, setSubjectCorrect] = useState<Record<string, number>>({ math: 0, english: 0, chinese: 0 });
  const [stageSummary, setStageSummary] = useState<Record<string, { level_code: string; stage_code: string; title: string }>>({});
  const [reviewPairs, setReviewPairs] = useState<CheckinReviewPair[]>([]);
  const [showReviewGame, setShowReviewGame] = useState(false);
  const [calendarMonthOffset, setCalendarMonthOffset] = useState<number>(0);
  const [monthCache, setMonthCache] = useState<Record<string, { date: string; is_freeze: boolean; mode: string }[]>>({});
  const [selectedMakeupDate, setSelectedMakeupDate] = useState<string | null>(null);
  const [showCardModal, setShowCardModal] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const loadStatus = () => {
    void api.getCheckinStatus().then((s) => {
      setStatus(s);
      onStatusChanged?.(s);
    });
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const todayStr = status?.today || new Date().toISOString().slice(0, 10);
  const [baseYear, baseMonth1] = todayStr.split("-").map(Number);
  const baseMonth0 = (baseMonth1 || 1) - 1;
  const viewDate = new Date(baseYear, baseMonth0 + calendarMonthOffset, 1);
  const viewYear = viewDate.getFullYear();
  const viewMonth0 = viewDate.getMonth();
  const viewMonthKey = `${viewYear}-${String(viewMonth0 + 1).padStart(2, "0")}`;

  useEffect(() => {
    if (calendarMonthOffset <= -2 && !(viewMonthKey in monthCache)) {
      void api.getCheckinMonthDays(viewMonthKey).then((res) => {
        setMonthCache((prev) => ({ ...prev, [res.month]: res.days }));
      });
    }
  }, [calendarMonthOffset, viewMonthKey, monthCache]);

  const startTasks = async () => {
    const res = await api.getCheckinTasks(mode);
    setTasks(res.tasks);
    setStatuses(res.tasks.map(() => "pending"));
    setStageSummary(res.stage_summary || {});
    setReviewPairs(res.review_pairs || []);
    setShowReviewGame(false);
    setIndex(0);
    setCorrectCount(0);
    setSubjectCorrect({ math: 0, english: 0, chinese: 0 });
    setFeedback(null);
    setSelectedOption(null);
    setAnswersMap({});
    setDoneResult(null);
  };

  const handleMakeup = async (targetDate: string) => {
    setActionMsg(null);
    try {
      const res = await api.makeupCheckin(targetDate);
      setStatus(res.status);
      onStatusChanged?.(res.status);
      setSelectedMakeupDate(null);
      const unlockTip = res.newly_unlocked.length > 0 ? `，解锁勋章：${res.newly_unlocked.join("、")}` : "";
      setActionMsg(`补签 ${targetDate.slice(5).replace("-", "月")}日 成功${unlockTip}`);
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : "补签失败");
    }
  };

  const handleExchangeCard = async () => {
    setActionMsg(null);
    try {
      const res = await api.exchangeMakeupCard();
      setStatus(res.status);
      onStarsUpdated(res.stars);
      onStatusChanged?.(res.status);
      setShowCardModal(false);
      setActionMsg("兑换成功，补卡券 +1 🎫");
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : "兑换失败");
    }
  };

  const handleAnswer = async (chosen: number | string) => {
    if (!tasks || feedback !== null || answersMap[index]) return;
    const current = tasks[index];
    const ok = String(chosen).trim() === String(current.answer);
    const nextCorrect = ok ? correctCount + 1 : correctCount;
    const nextSubjCorrect = {
      ...subjectCorrect,
      [current.subject]: (subjectCorrect[current.subject] || 0) + (ok ? 1 : 0),
    };
    const nextMap = { ...answersMap, [index]: { chosen, ok } };
    setAnswersMap(nextMap);
    setStatuses((prev) => prev.map((s, i) => (i === index ? (ok ? "correct" : "wrong") : s)));
    setCorrectCount(nextCorrect);
    setSubjectCorrect(nextSubjCorrect);
    setSelectedOption(chosen);
    setFeedback(ok ? "correct" : "wrong");
    playFeedbackTone(ok);

    const delayMs = current.mode === "arith_compare" ? 1300 : 850;
    setTimeout(async () => {
      setFeedback(null);
      setSelectedOption(null);
      if (Object.keys(nextMap).length >= tasks.length) {
        const res = await api.completeCheckin({
          mode,
          completed_count: tasks.length,
          target_count: tasks.length,
          subject_correct: nextSubjCorrect,
        });
        onStarsUpdated(res.stars);
        setStatus(res.status);
        onStatusChanged?.(res.status);
        setDoneResult({
          bonus_stars: res.bonus_stars,
          earned_makeup_cards: res.earned_makeup_cards,
          newly_unlocked: res.newly_unlocked,
          stage_advances: res.stage_advances,
        });
        setTasks(null);
        setShowReviewGame(reviewPairs.length > 0);
      } else {
        const nextIdx =
          tasks.findIndex((_, i) => i > index && !nextMap[i]) !== -1
            ? tasks.findIndex((_, i) => i > index && !nextMap[i])
            : tasks.findIndex((_, i) => !nextMap[i]);
        if (nextIdx !== -1) setIndex(nextIdx);
      }
    }, delayMs);
  };

  if (tasks) {
    const current = tasks[index];
    const savedAns = answersMap[index];
    const activeFeedback = feedback ?? (savedAns ? (savedAns.ok ? "correct" : "wrong") : null);
    const activeSelected = selectedOption ?? savedAns?.chosen ?? null;

    return (
      <div className="fixed top-14 inset-x-0 bottom-0 z-50 bg-gradient-to-b from-amber-50 to-sky-50 overflow-y-auto flex flex-col">
        <LearningLayout
          breadcrumbs={[
            { label: "快乐学园", onClick: onClose },
            { label: "每日打卡", onClick: () => setTasks(null) },
            {
              label:
                mode === "progress" && current && stageSummary[current.subject]
                  ? `${stageSummary[current.subject].level_code} · ${stageSummary[current.subject].title}`
                  : "每日打卡",
            },
          ]}
          alignBreadcrumbWithContent
          stickyTopClass="top-0"
        >
          <div className="flex-1 flex flex-col items-center p-2.5 sm:p-6">
          <div className="w-full max-w-6xl flex flex-col items-center">
            <QuizProgressDots
              total={tasks.length}
              currentIndex={index}
              statuses={statuses}
              onSelectIndex={(i) => {
                if (feedback === null) setIndex(i);
              }}
              accentColor="sky"
            />

            <div className="quiz-canvas border-sky-100 pt-3 sm:pt-11 mt-1.5 sm:mt-3">
              {activeFeedback && (
                <FeedbackBubble
                  key={`${index}-${activeFeedback}`}
                  variant={activeFeedback}
                  text={activeFeedback === "correct" ? "✓ 答对啦！" : `✕ 答案: ${current?.answer}`}
                />
              )}

              {current && (
                <UnifiedQuestionCard
                  question={current}
                  questionKey={index}
                  feedback={activeFeedback}
                  selectedOption={activeSelected}
                  onAnswer={(c) => void handleAnswer(c)}
                />
              )}
            </div>
          </div>
          </div>
        </LearningLayout>
      </div>
    );
  }

  const prevMonthDate = new Date(baseYear, baseMonth0 - 1, 1);
  const prevMonthFirstStr = status?.prev_month_prefix
    ? `${status.prev_month_prefix}-01`
    : `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, "0")}-01`;
  const daysInMonth = new Date(viewYear, viewMonth0 + 1, 0).getDate();
  const activeMonthDays =
    calendarMonthOffset === 0
      ? status?.month_days || []
      : calendarMonthOffset === -1
        ? status?.prev_month_days || []
        : monthCache[viewMonthKey] || [];
  const checkedSet = new Set(activeMonthDays.map((d) => d.date));
  const freezeSet = new Set(activeMonthDays.filter((d) => d.is_freeze).map((d) => d.date));
  const makeupCards = status?.makeup_cards ?? 0;
  const maxMakeupCards = status?.max_makeup_cards ?? 3;

  return (
    <div
      className={
        asPage
          ? "w-full max-w-4xl mx-auto px-4 pt-3 pb-24 lg:pb-6"
          : "fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      }
    >
      <div
        className={
          asPage
            ? "bg-white rounded-3xl w-full shadow-xs border-2 border-orange-100 flex flex-col overflow-hidden"
            : "bg-white rounded-3xl max-w-4xl w-full shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
        }
      >
        {asPage ? (
          <div className="shrink-0 flex items-center justify-between gap-2 px-4 pt-3 pb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                <Flame className="w-4 h-4" />
              </div>
              <span className="text-sm font-extrabold text-slate-800">
                连续 <span className="text-orange-600">{status?.streak ?? 0}</span> 天
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCardModal(true)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-xs font-extrabold active:scale-95"
              >
                <Ticket className="w-3.5 h-3.5" />
                {makeupCards}/{maxMakeupCards}
              </button>
              <span className="text-xs font-bold text-slate-400">
                累计 {status?.total_days ?? 0} 天
              </span>
            </div>
          </div>
        ) : (
          <div className="shrink-0 flex items-center justify-between gap-3 px-5 sm:px-6 pt-4 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                <Flame className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-800 leading-tight">每日学习打卡</h2>
                <p className="text-xs text-slate-500">
                  已连续打卡 <span className="font-extrabold text-orange-600">{status?.streak ?? 0}</span> 天 · 累计{" "}
                  {status?.total_days ?? 0} 天
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCardModal(true)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 text-xs font-extrabold transition-colors"
              >
                <Ticket className="w-3.5 h-3.5" />
                补卡券 {makeupCards}/{maxMakeupCards}
              </button>
              <button
                onClick={onClose}
                aria-label="关闭"
                className="shrink-0 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        <div className={asPage ? "p-3.5 sm:p-6" : "flex-1 overflow-y-auto p-5 sm:p-6"}>
        {showReviewGame && reviewPairs.length > 0 ? (
          <CheckinReviewGame
            pairs={reviewPairs}
            onCompleted={(stars) => onStarsUpdated(stars)}
            onBack={() => setShowReviewGame(false)}
          />
        ) : (
          <div className="flex flex-col gap-3.5 md:grid md:grid-cols-12 md:gap-5 md:items-start">
            {/* 1. Start Check-in Card (Mobile 1st, Desktop Top-Left) */}
            <div className="order-1 md:col-span-5 space-y-3">
              {doneResult && (
                <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-3 text-emerald-800 font-bold text-xs sm:text-sm flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>
                    今日打卡完成！{doneResult.bonus_stars > 0 ? `奖励 +${doneResult.bonus_stars} ⭐` : "今日已完成过打卡"}
                    {(doneResult.earned_makeup_cards ?? 0) > 0 && ` · 获赠 +${doneResult.earned_makeup_cards} 张补卡券 🎫`}
                    {doneResult.newly_unlocked.length > 0 && ` · 解锁勋章：${doneResult.newly_unlocked.join("、")}`}
                    {doneResult.stage_advances && doneResult.stage_advances.length > 0 && (
                      <> · 主线推进：{doneResult.stage_advances.map((a) => `${a.level_code}·${a.title}(${a.score}/10${a.passed_now ? " ✓" : ""})`).join("、")}</>
                    )}
                  </span>
                </div>
              )}

              {actionMsg && (
                <div className="bg-sky-50 border border-sky-200 rounded-2xl px-3.5 py-2.5 text-sky-800 font-bold text-xs flex items-center justify-between gap-2">
                  <span>{actionMsg}</span>
                  <button type="button" onClick={() => setActionMsg(null)} className="text-sky-500 font-extrabold">
                    ✕
                  </button>
                </div>
              )}

              <div className="bg-amber-50/70 border-2 border-amber-200 rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-600">
                    {status?.today_completed ? "今日已完成 ✓" : "数学 3 · 英语 3 · 语文 3"}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold whitespace-nowrap">
                    +3 ⭐
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 bg-amber-100/80 p-1 rounded-xl">
                  <button
                    onClick={() => setMode("progress")}
                    className={`py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                      mode === "progress" ? "bg-white text-orange-600 shadow-2xs" : "text-slate-500"
                    }`}
                  >
                    主线进度
                  </button>
                  <button
                    onClick={() => setMode("random")}
                    className={`py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                      mode === "random" ? "bg-white text-purple-600 shadow-2xs" : "text-slate-500"
                    }`}
                  >
                    随机盲盒 🎁
                  </button>
                </div>
                <button
                  onClick={() => void startTasks()}
                  className="w-full py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:opacity-95 text-white font-extrabold text-sm sm:text-base shadow active:scale-99 whitespace-nowrap"
                >
                  {status?.today_completed ? "再练一轮" : "开始打卡"}
                </button>
              </div>
            </div>

            {/* 2. Monthly Calendar (Mobile 2nd, Desktop Right) */}
            <div className="order-2 md:col-span-7 md:row-span-2">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-700">
                  <Calendar className="w-4 h-4 text-orange-500" />
                  {viewYear} 年 {viewMonth0 + 1} 月
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={viewYear <= 2000 && viewMonth0 === 0}
                    onClick={() => setCalendarMonthOffset((o) => o - 1)}
                    aria-label="上个月"
                    className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-35"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={calendarMonthOffset >= 0}
                    onClick={() => setCalendarMonthOffset((o) => Math.min(0, o + 1))}
                    aria-label="下个月"
                    className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-35"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="bg-slate-50 p-2.5 sm:p-3 rounded-2xl border border-slate-200">
                <div className="grid grid-cols-7 gap-1 sm:gap-1.5 mb-1 text-center">
                  {["一", "二", "三", "四", "五", "六", "日"].map((w, wi) => (
                    <div
                      key={w}
                      className={`text-[11px] font-extrabold ${wi >= 5 ? "text-rose-500" : "text-slate-500"}`}
                    >
                      {w}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                  {Array.from({ length: (new Date(viewYear, viewMonth0, 1).getDay() + 6) % 7 }).map((_, blankIdx) => (
                    <div key={`blank-${blankIdx}`} className="h-9 sm:h-11" />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const dayNum = i + 1;
                    const dStr = `${viewYear}-${String(viewMonth0 + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
                    const isDone = checkedSet.has(dStr);
                    const isFrz = freezeSet.has(dStr);
                    const isToday = todayStr === dStr;
                    const isPastMissed = dStr >= prevMonthFirstStr && dStr < todayStr && !isDone && !isFrz;
                    const isFuture = dStr > todayStr;
                    const sub = getDaySubLabel(viewYear, viewMonth0, dayNum);
                    const canTap = (isToday && !status?.today_completed) || isPastMissed;

                    return (
                      <button
                        key={dayNum}
                        type="button"
                        disabled={!canTap}
                        onClick={() => {
                          if (isToday && !status?.today_completed) {
                            void startTasks();
                          } else if (isPastMissed) {
                            setSelectedMakeupDate(dStr);
                          }
                        }}
                        className={`relative h-9 sm:h-11 rounded-xl flex flex-col items-center justify-center leading-tight transition-all ${
                          isFrz
                            ? "bg-sky-200 text-sky-900"
                            : isDone
                              ? "bg-orange-400 text-white"
                              : isPastMissed
                                ? "bg-white text-slate-700 border border-dashed border-sky-300 hover:bg-sky-50 active:scale-95 cursor-pointer"
                                : isFuture
                                  ? "bg-white/60 text-slate-400 border border-slate-100 opacity-55 cursor-default"
                                  : "bg-white text-slate-700 border border-slate-100 hover:bg-amber-50 active:scale-95"
                        } ${isToday ? "ring-2 ring-rose-500 ring-offset-1" : ""}`}
                      >
                        <span className="text-xs font-extrabold">{dayNum}</span>
                        <span
                          className={`text-[9px] font-bold truncate max-w-full px-0.5 ${
                            isDone || isFrz
                              ? "opacity-90"
                              : sub.isHoliday
                                ? "text-rose-500"
                                : "text-slate-400"
                          }`}
                        >
                          {sub.text}
                        </span>
                        {(isDone || isFrz) && (
                          <span className="absolute top-0.5 right-1 text-[9px] font-extrabold">
                            {isFrz ? "补" : "✓"}
                          </span>
                        )}
                        {isPastMissed && (
                          <span className="absolute top-0.5 right-1 text-[8px] font-extrabold text-sky-500">
                            补
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 3. Milestone Progress Bar (Mobile 3rd, Desktop Bottom-Left) */}
            <div className="order-3 md:col-span-5">
              {(() => {
                const badges = status?.badges || [];
                const unlockedList = badges.filter((b) => b.unlocked);
                const currentBadge = unlockedList[unlockedList.length - 1] || null;
                const nextBadge = badges.find((b) => !b.unlocked) || null;
                const nextVal = nextBadge
                  ? nextBadge.progress ?? (nextBadge.metric === "total" ? status?.total_days ?? 0 : status?.streak ?? 0)
                  : 1;
                const nextTarget = nextBadge ? nextBadge.days : 1;
                const pct = nextBadge ? Math.min(100, Math.round((nextVal / nextTarget) * 100)) : 100;

                return (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                        <span>{nextBadge ? nextBadge.emoji : currentBadge?.emoji || "🏆"}</span>
                        <span>
                          {nextBadge
                            ? `${nextBadge.title}（${unlockedList.length}/${badges.length}）`
                            : `已全部达成（${badges.length}/${badges.length}）`}
                        </span>
                      </div>
                      {nextBadge ? (
                        <span className="text-[11px] font-bold text-orange-600 shrink-0">
                          {nextVal} / {nextTarget} 天
                        </span>
                      ) : (
                        <span className="text-[11px] font-extrabold text-emerald-600 shrink-0">🎉</span>
                      )}
                    </div>

                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-9 gap-1 pt-0.5">
                      {badges.map((b, idx) => (
                        <div
                          key={b.code}
                          title={`Lv.${idx + 1} ${b.title}：${b.desc}`}
                          className={`flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl border transition-all ${
                            b.unlocked
                              ? "bg-amber-50 border-amber-300 shadow-2xs"
                              : nextBadge?.code === b.code
                                ? "bg-white border-orange-300 border-dashed"
                                : "bg-white/60 border-slate-200 opacity-45 grayscale"
                          }`}
                        >
                          <span className="text-base leading-none">{b.emoji}</span>
                          <span className="text-[9px] font-extrabold text-slate-600 mt-1 leading-none">
                            {b.days}天
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Makeup Confirm Modal */}
      {selectedMakeupDate && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xs w-full p-5 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center">
              <Ticket className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-800">
                补签 {selectedMakeupDate.slice(5).replace("-", "月")}日
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                当前补卡券：<span className="font-extrabold text-sky-600">{makeupCards}</span> / {maxMakeupCards} 张
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSelectedMakeupDate(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-600 font-bold text-sm"
              >
                取消
              </button>
              {makeupCards > 0 ? (
                <button
                  type="button"
                  onClick={() => void handleMakeup(selectedMakeupDate)}
                  className="flex-1 py-2.5 rounded-xl bg-sky-500 text-white font-extrabold text-sm shadow"
                >
                  使用 1 张补签
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMakeupDate(null);
                    setShowCardModal(true);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-amber-400 text-slate-900 font-extrabold text-sm shadow"
                >
                  去领补卡券
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Makeup Card Rules & Star Exchange Modal */}
      {showCardModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Ticket className="w-5 h-5 text-sky-600" />
                <h3 className="text-base font-extrabold text-slate-800">
                  补卡券（{makeupCards}/{maxMakeupCards}）
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCardModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs font-bold text-slate-600">
              <div className="bg-slate-50 rounded-xl p-2.5 flex items-center justify-between">
                <span>🔥 每连续打卡 7 天</span>
                <span className="text-orange-600">+1 张</span>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5 flex items-center justify-between">
                <span>🎯 高分打卡（≥8/9题）满 3 次</span>
                <span className="text-sky-600">
                  {status?.high_score_count ?? 0}/{status?.high_score_target ?? 3}
                </span>
              </div>
              <div className="bg-amber-50 rounded-xl p-2.5 flex items-center justify-between">
                <span>⭐ {status?.exchange_card_stars ?? 15} 星星兑换（每周1次）</span>
                <button
                  type="button"
                  disabled={!status?.can_exchange_card}
                  onClick={() => void handleExchangeCard()}
                  className="px-3 py-1 rounded-lg bg-amber-400 text-slate-900 font-extrabold disabled:opacity-45"
                >
                  {status?.exchanged_this_week ? "本周已兑" : makeupCards >= maxMakeupCards ? "已满" : "兑换"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
