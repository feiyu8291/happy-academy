import { useEffect, useState } from "react";
import { ArrowLeft, Award, Clock, Trophy, Zap } from "lucide-react";
import { api } from "../api";
import { ExamModal } from "../components/ExamModal";
import type { AssessmentResponse, SubjectAssessment, User } from "../types";

interface StudyTimeStats {
  today_seconds: number;
  week_seconds: number;
  total_seconds: number;
  recent_7_days: { date: string; label: string; seconds: number }[];
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} 秒`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins} 分钟`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs} 小时 ${rem} 分` : `${hrs} 小时`;
}

interface Props {
  user: User;
  onBack: () => void;
  onUserUpdated: (patch: { stars: number; subject_levels: Record<string, string> }) => void;
}

const STATUS_BADGE: Record<string, { text: string; cls: string }> = {
  passed: { text: "已通过", cls: "bg-emerald-100 text-emerald-700" },
  exam_ready: { text: "可考级", cls: "bg-amber-100 text-amber-800" },
  in_progress: { text: "学习中", cls: "bg-slate-100 text-slate-600" },
};

const LEVEL_ORDER = ["K1", "K2", "K3", "G1", "G2"];

export function LearningProgressPage({ user, onBack, onUserUpdated }: Props) {
  const [bySubject, setBySubject] = useState<{ subject: string; total: number; correct: number }[]>([]);
  const [studyTime, setStudyTime] = useState<StudyTimeStats | null>(null);
  const [assessment, setAssessment] = useState<AssessmentResponse | null>(null);
  const [activeSubjectTab, setActiveSubjectTab] = useState<"math" | "english" | "chinese">("math");
  const [examTarget, setExamTarget] = useState<{ subject: "math" | "english" | "chinese"; levelCode: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAll = () => {
    setLoading(true);
    void Promise.all([api.getMyStats(), api.getAssessment()])
      .then(([statsRes, assessRes]) => {
        setBySubject(statsRes.by_subject);
        setStudyTime(statsRes.study_time || null);
        setAssessment(assessRes);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAll();
  }, []);

  const renderSubjectAssessment = (assess: SubjectAssessment) => {
    const curIdx = LEVEL_ORDER.indexOf(assess.current_level);
    return (
      <div key={assess.subject} className="bg-white rounded-3xl p-3.5 sm:p-6 border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500" />
            <h3 className="text-sm sm:text-lg font-extrabold text-slate-800">
              {assess.subject === "math" ? "数学" : assess.subject === "english" ? "英语" : "语文"}考级进度
            </h3>
          </div>
          <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-sky-100 text-sky-800 text-[11px] sm:text-xs font-extrabold">
            当前 {assess.current_level}
          </span>
        </div>

        <div className="space-y-2">
          {assess.levels.map((lvl, idx) => {
            const badge = STATUS_BADGE[lvl.status] || STATUS_BADGE.in_progress;
            const pct = Math.round(lvl.recent_accuracy * 100);
            const isHigher = idx > curIdx;
            const isReady = lvl.status === "exam_ready";
            return (
              <div key={lvl.level_code} className="px-3 py-2.5 sm:p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <span className="font-extrabold text-slate-800 text-sm sm:text-base w-9 sm:w-10">{lvl.level_code}</span>
                    <span className={`text-[10px] sm:text-xs px-2 py-0.5 rounded-full font-bold ${badge.cls}`}>
                      {badge.text}
                    </span>
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-500 mt-1">
                    {lvl.total_count} 题 · 正确率 <span className="font-bold text-slate-700">{pct}%</span>
                    {lvl.best_exam_score > 0 && ` · 最高 ${lvl.best_exam_score} 分`}
                  </div>
                </div>

                <div className="shrink-0">
                  {isReady ? (
                    <button
                      onClick={() => setExamTarget({ subject: assess.subject, levelCode: lvl.level_code })}
                      className="flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold text-[11px] sm:text-xs shadow-2xs active:scale-95"
                    >
                      <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      升级考
                    </button>
                  ) : isHigher && lvl.status !== "passed" ? (
                    <button
                      onClick={() => setExamTarget({ subject: assess.subject, levelCode: lvl.level_code })}
                      className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px] sm:text-xs active:scale-95"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      跳级考
                    </button>
                  ) : lvl.status === "passed" ? (
                    <span className="text-[11px] sm:text-xs font-bold text-emerald-600">已通关 ✓</span>
                  ) : (
                    <span className="text-[11px] sm:text-xs text-slate-400">
                      差 {Math.max(0, assess.min_practice_count - lvl.total_count)} 题
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[calc(100dvh-104px)] p-3 sm:p-6 bg-slate-50">
      <div className="max-w-3xl mx-auto space-y-3.5 sm:space-y-5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs sm:text-sm font-extrabold shadow-2xs active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            返回
          </button>
          <span className="text-sm sm:text-base font-extrabold text-slate-800">学习记录与考级</span>
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl p-8 text-center text-slate-500 text-sm font-bold">正在加载...</div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              {bySubject.map((s) => {
                const rate = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
                const label = s.subject === "math" ? "数学" : s.subject === "english" ? "英语" : "语文";
                const cls =
                  s.subject === "math"
                    ? "border-sky-100 bg-sky-50/40 text-sky-700"
                    : s.subject === "english"
                      ? "border-emerald-100 bg-emerald-50/40 text-emerald-700"
                      : "border-rose-100 bg-rose-50/40 text-rose-700";
                return (
                  <div key={s.subject} className={`bg-white rounded-2xl p-2.5 sm:p-4 border-2 shadow-2xs text-center ${cls}`}>
                    <div className="text-[11px] sm:text-xs font-extrabold">{label}</div>
                    <div className="text-lg sm:text-2xl font-black text-slate-800 mt-0.5">{rate}%</div>
                    <div className="text-[10px] sm:text-xs font-bold text-slate-400">{s.total} 题</div>
                  </div>
                );
              })}
            </div>

            {studyTime && (
              <div className="bg-white rounded-3xl p-3.5 sm:p-6 border border-emerald-200 shadow-xs space-y-3">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600" />
                  <h3 className="text-sm sm:text-lg font-extrabold text-slate-800">学习时长</h3>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  <div className="bg-emerald-50 rounded-2xl p-2.5 sm:p-3.5 text-center border border-emerald-100">
                    <div className="text-[11px] sm:text-xs font-bold text-emerald-700">今日</div>
                    <div className="text-sm sm:text-xl font-extrabold text-emerald-800 mt-0.5 sm:mt-1">
                      {formatDuration(studyTime.today_seconds)}
                    </div>
                  </div>
                  <div className="bg-sky-50 rounded-2xl p-2.5 sm:p-3.5 text-center border border-sky-100">
                    <div className="text-[11px] sm:text-xs font-bold text-sky-700">近 7 天</div>
                    <div className="text-sm sm:text-xl font-extrabold text-sky-800 mt-0.5 sm:mt-1">
                      {formatDuration(studyTime.week_seconds)}
                    </div>
                  </div>
                  <div className="bg-amber-50 rounded-2xl p-2.5 sm:p-3.5 text-center border border-amber-100">
                    <div className="text-[11px] sm:text-xs font-bold text-amber-700">总时长</div>
                    <div className="text-sm sm:text-xl font-extrabold text-amber-800 mt-0.5 sm:mt-1">
                      {formatDuration(studyTime.total_seconds)}
                    </div>
                  </div>
                </div>

                {(() => {
                  const maxSec = Math.max(60, ...studyTime.recent_7_days.map((d) => d.seconds));
                  return (
                    <div className="grid grid-cols-7 gap-1.5 sm:gap-2 items-end h-24 sm:h-28 bg-slate-50 rounded-2xl p-2.5 sm:p-3 border border-slate-100">
                      {studyTime.recent_7_days.map((d) => {
                        const mins = Math.round(d.seconds / 60);
                        const heightPct = d.seconds > 0 ? Math.max(12, Math.round((d.seconds / maxSec) * 100)) : 4;
                        return (
                          <div key={d.date} className="flex flex-col items-center justify-end h-full gap-1">
                            <span className="text-[10px] font-bold text-slate-500">
                              {d.seconds > 0 ? `${mins}m` : "0"}
                            </span>
                            <div className="w-full flex-1 flex items-end justify-center">
                              <div
                                className={`w-4 sm:w-7 rounded-t-lg transition-all ${
                                  d.seconds > 0 ? "bg-emerald-400" : "bg-slate-200"
                                }`}
                                style={{ height: `${heightPct}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-extrabold text-slate-600">{d.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            )}

            {assessment && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-1 bg-slate-200/70 p-1 rounded-2xl">
                  {(
                    [
                      { key: "math", label: "数学" },
                      { key: "english", label: "英语" },
                      ...(assessment.chinese ? [{ key: "chinese" as const, label: "语文" }] : []),
                    ] as { key: "math" | "english" | "chinese"; label: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveSubjectTab(tab.key)}
                      className={`py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all ${
                        activeSubjectTab === tab.key ? "bg-white text-sky-600 shadow-2xs" : "text-slate-500"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {activeSubjectTab === "math" && renderSubjectAssessment(assessment.math)}
                {activeSubjectTab === "english" && renderSubjectAssessment(assessment.english)}
                {activeSubjectTab === "chinese" && assessment.chinese && renderSubjectAssessment(assessment.chinese)}
              </div>
            )}
          </>
        )}
      </div>

      {examTarget && (
        <ExamModal
          subject={examTarget.subject}
          levelCode={examTarget.levelCode}
          onClose={() => setExamTarget(null)}
          onCompleted={(res) => {
            onUserUpdated({ stars: res.stars, subject_levels: res.subject_levels });
            loadAll();
          }}
        />
      )}
    </div>
  );
}
