import { useEffect, useRef, useState, type ReactNode } from "react";
import { Award, Keyboard, Loader2, PenTool, RotateCcw, Sparkles, Volume2 } from "lucide-react";
import { api } from "../api";
import type { BreadcrumbItem } from "../components/Breadcrumb";
import { ExamModal } from "../components/ExamModal";
import { FeedbackBubble } from "../components/FeedbackBubble";
import { LearningLayout } from "../components/LearningLayout";
import { LevelSidebarMenu } from "../components/LevelSidebarMenu";
import { QuizSections } from "../components/QuizSections";
import { QuizProgressDots, type QuestionTrackStatus } from "../components/QuizProgressDots";
import { StageMapView } from "../components/StageMapView";
import { ArithmeticQuiz, getDivShareTiming, isArithMode } from "../components/math/ArithmeticQuiz";
import { FormulaWallModal } from "../components/math/FormulaWallModal";
import { hasK123OwnAnswer, K123Games } from "../components/math/K123Games";
import { MathLobby, type MathActivityType } from "../components/math/MathLobby";
import { MathScratchpad } from "../components/math/MathScratchpad";
import { SkillLibraryView } from "../components/math/SkillLibraryView";
import { hasThinkingOwnAnswer, ThinkingInteractiveGames } from "../components/math/ThinkingInteractiveGames";
import { useSpeech } from "../hooks/useSpeech";
import type { MathQuestion, SubjectAssessment, User } from "../types";
import { playFeedbackTone, stopSpeech } from "../utils/audio";
import { COMPARE_OPTION_META } from "../utils/mathCompare";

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

const SCRATCHPAD_MODES = new Set([
  "arith_chain",
  "arith_compare",
  "add_100",
  "sub_100",
  "arith_mix_100",
  "mult_mix",
  "div_remainder",
  "add_1000",
  "sub_1000",
  "mult_2digit",
  "div_multi",
  "arith_bracket",
  "rect_measure",
  "decimal_1d",
  "unit_time",
  "money_shop",
  "number_pattern",
  "thinking_ch04",
  "thinking_ch19",
]);

const ACTIVITY_TITLES: Record<MathActivityType, string> = {
  mixed: "综合闯关",
  sense: "数感与比较",
  arithmetic: "加减与数列",
  muldiv: "乘除乐园",
  geometry: "几何与空间",
  logic_life: "逻辑与生活",
  skills_olympiad: "技巧与奥数",
};

interface SubModeItem {
  code: string;
  level: string;
  title: string;
  desc: string;
  emoji: string;
}

function getSubModes(activity: MathActivityType, level: string): SubModeItem[] {
  if (activity === "sense") {
    const allSense: SubModeItem[] = [
      { code: "count_match", level: "K1", title: "1-5 点数", desc: "点一点数数量", emoji: "🔢" },
      { code: "feed_animal", level: "K1", title: "1-5 喂食", desc: "按数字喂动物", emoji: "🍓" },
      { code: "thinking_ch09", level: "K1", title: "数的大小比较", desc: "> < = 比多少", emoji: "⚖️" },
      { code: "count_match", level: "K2", title: "1-10 点数", desc: "点一点数数量", emoji: "🔢" },
      { code: "feed_animal", level: "K2", title: "1-8 喂食", desc: "按数字喂动物", emoji: "🍓" },
      { code: "one_to_one", level: "K2", title: "左右配对消除", desc: "点击配对消除", emoji: "🔗" },
      { code: "compare_count", level: "K3", title: "比一比多少", desc: "选出较多或较少", emoji: "⚖️" },
      { code: "one_to_one", level: "K3", title: "进阶配对消除", desc: "多组配对消除", emoji: "🔗" },
      { code: "arith_compare", level: "G1", title: "算式比大小", desc: "计算后选 > < =", emoji: "⚖️" },
      { code: "frac_compare", level: "G3", title: "分数比大小", desc: "同分母/同分子比较", emoji: "🍕" },
    ];
    if (level === "ALL") return allSense;
    return allSense.filter((x) => x.level === level || (level >= "G1" && x.level === "K3"));
  }
  if (activity === "arithmetic") {
    const allArith: SubModeItem[] = [
      { code: "thinking_ch13", level: "K1", title: "操作中的加法", desc: "实物分合学加法", emoji: "➕" },
      { code: "thinking_ch16", level: "K1", title: "操作中的减法", desc: "实物拿走学减法", emoji: "➖" },
      { code: "add_10", level: "K3", title: "10以内加法启蒙", desc: "苹果计数辅助", emoji: "🍎" },
      { code: "sub_10", level: "K3", title: "10以内减法启蒙", desc: "图形划掉辅助", emoji: "🍏" },
      { code: "number_pattern", level: "K3", title: "基础找规律填数", desc: "+1 / +2 找规律", emoji: "🔢" },
      { code: "add_20", level: "G1", title: "20以内加法", desc: "进位与不进位", emoji: "➕" },
      { code: "make_ten", level: "G1", title: "凑十法专练", desc: "拆小数凑十相加", emoji: "🔟" },
      { code: "sub_20", level: "G1", title: "20以内减法", desc: "退位与不退位", emoji: "➖" },
      { code: "break_ten", level: "G1", title: "破十法与平十法", desc: "拆数先减 10", emoji: "✂️" },
      { code: "add_tens", level: "G1", title: "整十数加减", desc: "整十数口算", emoji: "🔟" },
      { code: "arith_fill", level: "G1", title: "加减填空", desc: "逆向填缺数", emoji: "🧩" },
      { code: "arith_chain", level: "G1", title: "连加连减混合", desc: "20以内三步连算", emoji: "🔗" },
      { code: "arith_compare", level: "G1", title: "算式比大小", desc: "计算后选 > < =", emoji: "⚖️" },
      { code: "number_pattern", level: "G1", title: "进阶找规律填数", desc: "2/3/5/10 跳数", emoji: "📈" },
      { code: "add_100", level: "G2", title: "百以内加法", desc: "两位数进退位", emoji: "💯" },
      { code: "sub_100", level: "G2", title: "百以内减法", desc: "两位数退位减", emoji: "📉" },
      { code: "arith_mix_100", level: "G2", title: "百以内加减混合", desc: "两位数两步口算", emoji: "🚀" },
      { code: "number_pattern", level: "G2", title: "高阶数列推理", desc: "等差数列填空", emoji: "💡" },
      { code: "add_1000", level: "G3", title: "千以内加法", desc: "三位数进位竖式", emoji: "🧮" },
      { code: "sub_1000", level: "G3", title: "千以内减法", desc: "三位数退位竖式", emoji: "📐" },
      { code: "decimal_1d", level: "G3", title: "一位小数加减", desc: "对齐小数点计算", emoji: "🔹" },
      { code: "frac_compare", level: "G3", title: "分数比大小", desc: "同分母/同分子比较", emoji: "🍕" },
      { code: "number_pattern", level: "G3", title: "二阶数列推理", desc: "递增差与乘加规律", emoji: "💡" },
    ];
    if (level === "ALL") return allArith;
    if (level === "K1" || level === "K2") return allArith.filter((x) => x.level === "K1" || x.level === "K3");
    return allArith.filter((x) => x.level === level);
  }
  if (activity === "muldiv") {
    const allMulDiv: SubModeItem[] = [
      { code: "div_share", level: "K3", title: "平均分启蒙", desc: "实物均分给伙伴", emoji: "🍓" },
      { code: "div_share", level: "G1", title: "平均分进阶", desc: "大数均分与口诀", emoji: "🍪" },
      { code: "mult_random", level: "G2", title: "乘法乱序", desc: "乘法表随机抽测", emoji: "✖️" },
      { code: "mult_formula", level: "G2", title: "乘法口诀填空", desc: "逆向填缺乘数", emoji: "🧩" },
      { code: "mult_mix", level: "G2", title: "乘加启蒙", desc: "先乘后加混合", emoji: "🚀" },
      { code: "div_table", level: "G2", title: "表内除法", desc: "乘法逆运算练习", emoji: "➗" },
      { code: "div_fill", level: "G2", title: "除法填空", desc: "求被除数或除数", emoji: "🎯" },
      { code: "div_remainder", level: "G2", title: "有余数除法", desc: "认识余数含义", emoji: "🎁" },
      { code: "mult_2digit", level: "G3", title: "两位数乘两位数", desc: "支持草稿纸列竖式", emoji: "✖️" },
      { code: "div_multi", level: "G3", title: "多位数除以一位数", desc: "两/三位数除法进阶", emoji: "➗" },
      { code: "arith_bracket", level: "G3", title: "带括号混合运算", desc: "四则运算顺序挑战", emoji: "🧠" },
    ];
    if (level === "ALL") return allMulDiv;
    if (level === "K1" || level === "K2") return allMulDiv.filter((x) => x.level === "K3");
    return allMulDiv.filter((x) => x.level === level);
  }
  if (activity === "geometry") {
    const allGeo: SubModeItem[] = [
      { code: "shape_find", level: "K1", title: "图上找形状圈选", desc: "点击圈出图形", emoji: "⭕" },
      { code: "drag_sort", level: "K1", title: "图形拖拽分类", desc: "拖进圆形/方形篮", emoji: "🧺" },
      { code: "thinking_ch01", level: "K1", title: "认识圆柱", desc: "辨认圆柱立体", emoji: "🥫" },
      { code: "shape_find", level: "K2", title: "进阶找形状圈选", desc: "辨认多种图形", emoji: "🔺" },
      { code: "thinking_ch08", level: "K2", title: "图形拼接", desc: "选出正确拼图", emoji: "🧩" },
      { code: "thinking_ch15", level: "K2", title: "空间方位辨别", desc: "上下左右与前后", emoji: "🧭" },
      { code: "thinking_ch10", level: "K3", title: "轴对称图形", desc: "判断折叠重合", emoji: "🦋" },
      { code: "thinking_ch12", level: "K3", title: "图形等分", desc: "二等分与四等分", emoji: "🍕" },
      { code: "thinking_ch17", level: "G1", title: "图形的运动", desc: "平移·旋转·翻折", emoji: "🔄" },
      { code: "thinking_ch20", level: "G1", title: "柱体探秘", desc: "切面与展开图", emoji: "📦" },
      { code: "thinking_ch17", level: "G3", title: "图形运动进阶", desc: "平移·旋转·翻折综合", emoji: "🔄" },
      { code: "thinking_ch20", level: "G3", title: "柱体切面探秘", desc: "立体图形展开与截面", emoji: "📦" },
      { code: "rect_measure", level: "G3", title: "周长与面积", desc: "长方形与正方形计算", emoji: "📐" },
    ];
    if (level === "ALL") return allGeo;
    if (level === "G2") return allGeo.filter((x) => x.level === "G1" || x.level === "K3");
    return allGeo.filter((x) => x.level === level);
  }
  if (activity === "logic_life") {
    const allLogicLife: SubModeItem[] = [
      { code: "thinking_ch05", level: "K1", title: "多角度分类", desc: "按颜色形状分类", emoji: "🗂️" },
      { code: "clock_read", level: "K2", title: "认识整点时钟", desc: "看指针认整点", emoji: "🕒" },
      { code: "thinking_ch02", level: "K2", title: "守恒认知", desc: "数量体积守恒", emoji: "🥤" },
      { code: "thinking_ch03", level: "K2", title: "注意力训练", desc: "听数串与抗干扰", emoji: "🎯" },
      { code: "thinking_ch04", level: "K2", title: "故事题运算", desc: "看图列算式", emoji: "📖" },
      { code: "thinking_ch07", level: "K2", title: "基础迷宫游戏", desc: "4×4 / 5×5 迷宫", emoji: "🌀" },
      { code: "thinking_ch11", level: "K2", title: "周期规律推理", desc: "AB/AAB 重复规律", emoji: "🔁" },
      { code: "shape_find", level: "K3", title: "圈选单双数/图形", desc: "图上圈出目标", emoji: "🔍" },
      { code: "drag_sort", level: "K3", title: "数字拖拽分类", desc: "单双数/大小分类", emoji: "🧺" },
      { code: "money_shop", level: "K3", title: "买文具算总价", desc: "计算两样总价", emoji: "🛒" },
      { code: "thinking_ch06", level: "K3", title: "统计柱状图", desc: "分类计数看图表", emoji: "📊" },
      { code: "thinking_ch07_adv", level: "K3", title: "复杂迷宫挑战", desc: "6×6 / 7×7 大迷宫", emoji: "🧭" },
      { code: "thinking_ch14", level: "K3", title: "方格与数独游戏", desc: "舒尔特与 4×4 数独", emoji: "🔢" },
      { code: "thinking_ch18", level: "K3", title: "趣味测量游戏", desc: "自然长度测量", emoji: "📏" },
      { code: "clock_read", level: "G1", title: "认识整点与半点", desc: "整点与 30 分", emoji: "🕰️" },
      { code: "money_shop", level: "G1", title: "购物找零小管家", desc: "10/20元算找零", emoji: "💰" },
      { code: "thinking_ch19", level: "G1", title: "类比推理", desc: "图形数字类比", emoji: "💡" },
      { code: "clock_read", level: "G2", title: "认识一刻与三刻", desc: "15/30/45 分认读", emoji: "⏱️" },
      { code: "drag_sort", level: "G2", title: "高阶数字拖拽分类", desc: "奇偶与大小区间", emoji: "🧺" },
      { code: "thinking_ch14", level: "G3", title: "高阶方格数独", desc: "舒尔特与 4×4 数独挑战", emoji: "🔢" },
      { code: "thinking_ch07_adv", level: "G3", title: "复杂迷宫挑战", desc: "7×7 高难度迷宫", emoji: "🧭" },
      { code: "thinking_ch19", level: "G3", title: "高阶类比推理", desc: "图形与数列规律类比", emoji: "💡" },
      { code: "clock_read", level: "G3", title: "非整点精确时钟", desc: "1 分钟小格刻度认读", emoji: "🕒" },
      { code: "unit_time", level: "G3", title: "时间与单位换算", desc: "经过时间与千米/吨", emoji: "⏱️" },
      { code: "money_shop", level: "G3", title: "多件购物与找零", desc: "50/100 元结算找零", emoji: "💰" },
    ];
    if (level === "ALL") return allLogicLife;
    return allLogicLife.filter((x) => x.level === level);
  }
  const allMixed: SubModeItem[] = [
    { code: "", level: "K1", title: "启蒙综合闯关", desc: "1-5 点数与喂食", emoji: "🧸" },
    { code: "", level: "K2", title: "进阶综合闯关", desc: "点数·喂食·配对", emoji: "🌟" },
    { code: "", level: "K3", title: "衔接综合闯关", desc: "比多少·10内加减", emoji: "⚖️" },
    { code: "", level: "G1", title: "一年级综合闯关", desc: "20内加减·整十数", emoji: "➕" },
    { code: "", level: "G2", title: "二年级综合闯关", desc: "乘法·乘加·百内加", emoji: "✖️" },
    { code: "", level: "G3", title: "三年级综合闯关", desc: "千内加减·两位数乘法", emoji: "🏆" },
  ];
  return level === "ALL" ? allMixed : allMixed.filter((x) => x.level === level);
}

export function MathPlayground({ user, onStarsUpdated, onUserUpdated, breadcrumbs, subjectSidebar }: Props) {
  const rawLevel = user.subject_levels.math || "K1";
  const defaultLevel = rawLevel === "K0" ? "K1" : rawLevel;

  const [activeActivity, setActiveActivity] = useState<MathActivityType | null>(null);
  const [selectedLevel, setSelectedLevel] = useState("ALL");
  const [selectedMode, setSelectedMode] = useState("");
  const [quizLevel, setQuizLevel] = useState(defaultLevel);
  const [inQuiz, setInQuiz] = useState(false);
  const [useKeypad, setUseKeypad] = useState(false);
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [showFormulaWall, setShowFormulaWall] = useState(false);
  const { loadingKey, speak } = useSpeech();
  const [assess, setAssess] = useState<SubjectAssessment | null>(null);
  const [showExam, setShowExam] = useState(false);
  const [activeStage, setActiveStage] = useState<{ levelCode: string; stageCode: string; title: string } | null>(null);
  const [stageResult, setStageResult] = useState<{ earned_stars: number; passed: boolean } | null>(null);

  const [questions, setQuestions] = useState<MathQuestion[]>([]);
  const [quizTitle, setQuizTitle] = useState<string>("");
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [trackMap, setTrackMap] = useState<
    Record<number, { status: QuestionTrackStatus; wrongAttempts: (number | string)[]; chosen: number | string | null; submitted: boolean }>
  >({});
  const [roundScore, setRoundScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const autoTimerRef = useRef<number | null>(null);

  const curTrack = trackMap[index] || { status: "pending" as QuestionTrackStatus, wrongAttempts: [], chosen: null, submitted: false };
  const isResolved = curTrack.status === "correct" || curTrack.status === "fixed";
  const feedback: "correct" | "wrong" | null = curTrack.status === "pending" ? null : isResolved ? "correct" : "wrong";
  const selectedOption = curTrack.chosen;

  const clearAutoTimer = () => {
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

  useEffect(() => {
    void api.getAssessment().then((r) => setAssess(r.math)).catch(() => {});
  }, [user.stars]);

  const enterActivity = (act: MathActivityType) => {
    setActiveActivity(act);
    setSelectedLevel("ALL");
  };

  const startQuiz = async (
    modeCode: string,
    targetLevel: string,
    title?: string,
    stageInfo?: { levelCode: string; stageCode: string; title: string }
  ) => {
    clearAutoTimer();
    stopSpeech();
    setShowScratchpad(false);
    setActiveStage(stageInfo || null);
    setStageResult(null);
    setQuizTitle(title || ACTIVITY_TITLES[activeActivity || "mixed"]);
    setSelectedMode(modeCode);
    setQuizLevel(targetLevel);
    setInQuiz(true);
    setLoading(true);
    setFinished(false);
    setIndex(0);
    setRoundScore(0);
    setTrackMap({});
    try {
      if (stageInfo) {
        const res = await api.getStageQuestions("math", targetLevel, stageInfo.stageCode);
        setQuestions(res.questions || []);
      } else {
        const res = await api.getMathQuestions(targetLevel, user.daily_limit || 10, modeCode || undefined);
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
          subject: "math",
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

    if (!curTrack.submitted) {
      if (isCorrect) setRoundScore((s) => s + 1);
      try {
        const res = await api.submitMath({
          level_code: current.level_code,
          item_key: current.item_key,
          question_payload: { ...current, chosen },
          is_correct: isCorrect,
        });
        onStarsUpdated(res.stars);
      } catch {
        // Ignore
      }
    }

    if (isCorrect) {
      clearAutoTimer();
      const targetIdx = index;
      const isCompareMode =
        current.mode === "arith_compare" ||
        current.mode === "frac_compare" ||
        current.thinking_data?.subtype === "symbol" ||
        current.thinking_kind === "triple_compare";
      const isPuzzleMode = Boolean(current.thinking_data?.puzzle_target);
      const isPeriodMode =
        current.thinking_kind === "cycle_fill_mid" ||
        (current.thinking_kind === "sequence_logic" && current.thinking_data?.subtype === "period");
      const isArithFlyMode =
        !current.thinking_kind &&
        !useKeypad &&
        current.mode !== "div_share" &&
        (Boolean(current.split_hint) ||
          current.prompt.includes("( ? )") ||
          /=\s*\?$/.test(current.prompt.trim()));
      const isPatternFlyMode = current.mode === "number_pattern";
      const isDivShareMode = current.mode === "div_share";
      const delayMs = isPuzzleMode
        ? 2200
        : isDivShareMode
          ? getDivShareTiming(current.a || 6).totalMs + 1120
          : isCompareMode || isPeriodMode || isArithFlyMode || isPatternFlyMode
            ? 1650
            : 850;
      autoTimerRef.current = window.setTimeout(() => {
        if (targetIdx + 1 >= questions.length) setFinished(true);
        else setIndex(targetIdx + 1);
      }, delayMs);
    }
  };

  if (!activeActivity) {
    return (
      <LearningLayout breadcrumbs={breadcrumbs} sidebar={subjectSidebar}>
        <div className="space-y-4">
          {assess?.current_exam_ready && (
            <button
              onClick={() => setShowExam(true)}
              className="w-full p-4 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 text-slate-900 font-extrabold shadow-sm flex items-center justify-between active:scale-99"
            >
              <span className="flex items-center gap-2">
                <Award className="w-5 h-5" />
                数学 {assess.current_level} 练习已达标！点击参加升级考级（90 分晋级 +5⭐）
              </span>
              <span className="px-3 py-1 rounded-xl bg-white/80 text-xs">立即考级 →</span>
            </button>
          )}
          <MathLobby
            mathLevel={user.subject_levels.math}
            onSelectActivity={enterActivity}
            onOpenFormulaWall={() => setShowFormulaWall(true)}
          />
          {showFormulaWall && <FormulaWallModal onClose={() => setShowFormulaWall(false)} />}
          {showExam && assess && (
            <ExamModal
              subject="math"
              levelCode={assess.current_level}
              onClose={() => setShowExam(false)}
              onCompleted={(res) => {
                onUserUpdated?.({ stars: res.stars, subject_levels: res.subject_levels });
                void api.getAssessment().then((r) => setAssess(r.math));
              }}
            />
          )}
        </div>
      </LearningLayout>
    );
  }

  const activityTitle = ACTIVITY_TITLES[activeActivity];

  if (activeActivity === "skills_olympiad") {
    const ml = user.subject_levels.math || "K1";
    const defaultStage = ["G7", "G8", "G9"].includes(ml)
      ? "middle"
      : ["G3", "G4", "G5", "G6"].includes(ml)
        ? "primary_high"
        : "ALL";
    return (
      <SkillLibraryView
        breadcrumbs={[...breadcrumbs, { label: activityTitle }]}
        defaultStage={defaultStage}
        onStarsUpdated={onStarsUpdated}
      />
    );
  }

  if (inQuiz) {
    const quizBreadcrumbs = [
      ...breadcrumbs,
      { label: activityTitle, onClick: () => setInQuiz(false) },
      { label: quizTitle || activityTitle },
    ];
    const renderQuiz = (content?: ReactNode) => (
      <LearningLayout breadcrumbs={quizBreadcrumbs} alignBreadcrumbWithContent>
        {content}
      </LearningLayout>
    );
    if (loading) {
      return renderQuiz(
        <div className="min-h-[calc(100vh-56px)] flex items-center justify-center bg-sky-50 text-2xl font-bold text-sky-700">
          正在准备题目...
        </div>
      );
    }
    if (finished) {
      return renderQuiz(
        <div className="min-h-[calc(100vh-56px)] flex flex-col items-center justify-center p-6 bg-gradient-to-b from-amber-50 to-sky-50 text-center">
          <div className="text-7xl mb-4">🎉</div>
          <h2 className="text-4xl font-extrabold text-slate-800 mb-2">太棒啦，{user.name}！</h2>
          <p className="text-xl text-slate-600 mb-6">
            本轮答对 <span className="font-bold text-emerald-600">{roundScore}</span> / {questions.length} 题！
          </p>
          {activeStage && stageResult && (
            <div className="mb-6 px-6 py-3 rounded-2xl bg-amber-100 text-amber-900 font-extrabold text-lg">
              {stageResult.passed
                ? `🎉 关卡过关！评定 ${"★".repeat(stageResult.earned_stars)}（全局星星奖励已发放）`
                : "正确率未达 60%，再试一次即可解锁下一关！"}
            </div>
          )}
          <div className="flex gap-4">
            <button
              onClick={() => {
                stopSpeech();
                setInQuiz(false);
              }}
              className="px-8 py-4 rounded-2xl bg-white border-2 border-slate-200 font-bold text-xl text-slate-700"
            >
              返回列表
            </button>
            <button onClick={() => void startQuiz(selectedMode, quizLevel, quizTitle, activeStage || undefined)} className="flex items-center gap-2 px-8 py-4 rounded-2xl bg-sky-500 text-white font-bold text-xl shadow-md">
              <RotateCcw className="w-6 h-6" />
              再玩一轮
            </button>
          </div>
        </div>
      );
    }

    const current = questions[index];
    if (!current) return renderQuiz();
    const isArith = isArithMode(current.mode);
    const hideKeypadToggle =
      current.mode === "arith_compare" ||
      current.mode === "frac_compare" ||
      current.mode === "decimal_1d" ||
      current.mode === "div_remainder";
    const hideSpeakBtn = isArith && !current.split_hint && current.mode !== "div_share";
    const allowScratchpad =
      SCRATCHPAD_MODES.has(current.mode || "") || SCRATCHPAD_MODES.has(selectedMode);
    const isThinking = Boolean(current.thinking_kind);

    return renderQuiz(
      <div className="min-h-[calc(100dvh-104px)] p-2.5 sm:p-6 bg-gradient-to-b from-sky-50 to-indigo-50 flex flex-col items-center">
        <QuizProgressDots
          total={questions.length}
          currentIndex={index}
          statuses={questions.map((_, idx) => trackMap[idx]?.status || "pending")}
          onSelectIndex={(idx) => {
            clearAutoTimer();
            stopSpeech();
            setIndex(idx);
          }}
          accentColor="sky"
        />
        <div className="w-full max-w-6xl flex flex-col lg:flex-row items-start justify-center gap-4 mt-1.5 sm:mt-3">
        <div className="quiz-canvas border-sky-100 pt-3 sm:pt-11 flex-1 min-w-0">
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
              hint={curTrack.status === "wrong" ? current.formula_hint : undefined}
            />
          )}

          <div className="quiz-canvas-heading flex flex-row items-center justify-between gap-2 bg-sky-50 border-2 border-sky-100 rounded-2xl p-2.5 sm:p-4">
            <div className="text-left min-w-0 flex-1">
              <div className="text-sm sm:text-lg font-extrabold text-slate-800 leading-snug">
                {hideSpeakBtn ? "算出正确答案" : current.prompt}
              </div>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {isArith && !hideKeypadToggle && (
                <button
                  type="button"
                  onClick={() => setUseKeypad((k) => !k)}
                  className={`flex items-center gap-1 px-2.5 py-2 sm:px-4 sm:py-3 rounded-xl sm:rounded-2xl border font-bold text-xs sm:text-sm transition-all active:scale-95 ${
                    useKeypad
                      ? "bg-indigo-600 text-white border-transparent shadow"
                      : "bg-white hover:bg-slate-50 text-slate-700 border-sky-200 shadow-xs"
                  }`}
                >
                  <Keyboard className="w-4 h-4" />
                  <span className="hidden sm:inline">{useKeypad ? "数字键盘" : "切换键盘"}</span>
                </button>
              )}
              {allowScratchpad && (
                <button
                  type="button"
                  onClick={() => setShowScratchpad((s) => !s)}
                  className={`flex items-center gap-1 px-2.5 py-2 sm:px-3.5 sm:py-3 rounded-xl sm:rounded-2xl border font-bold text-xs sm:text-sm transition-all active:scale-95 ${
                    showScratchpad
                      ? "bg-amber-500 text-white border-transparent shadow"
                      : "bg-white hover:bg-amber-50 text-slate-700 border-sky-200 shadow-xs"
                  }`}
                >
                  <PenTool className="w-4 h-4" />
                  <span className="hidden sm:inline">{showScratchpad ? "收起草稿" : "草稿纸"}</span>
                </button>
              )}
              {!hideSpeakBtn && (
                <button
                  type="button"
                  disabled={loadingKey === "math-prompt"}
                  onClick={() => void speak("math-prompt", current.prompt, "zh")}
                  className="flex items-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-6 sm:py-3 rounded-xl sm:rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-sm sm:text-base shadow active:scale-95 disabled:opacity-70 shrink-0 transition-all"
                >
                  {loadingKey === "math-prompt" ? (
                    <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                  ) : (
                    <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                  )}
                  <span>{loadingKey === "math-prompt" ? "准备播放中..." : "朗读"}</span>
                </button>
              )}
            </div>
          </div>

          {isArith ? (
            <ArithmeticQuiz
              key={index}
              question={current}
              useKeypad={useKeypad}
              feedback={feedback}
              selectedOption={selectedOption}
              wrongAttempts={curTrack.wrongAttempts}
              onAnswer={handleAnswer}
            />
          ) : isThinking ? (
            <QuizSections
              key={index}
              question={(
                <ThinkingInteractiveGames
                  question={current}
                  feedback={feedback}
                  selectedOption={selectedOption}
                  wrongAttempts={curTrack.wrongAttempts}
                  onAnswer={handleAnswer}
                />
              )}
              answer={(current.options && !hasThinkingOwnAnswer(current) && (
                <div
                  className={
                    current.options.length === 3
                      ? "grid grid-cols-3 gap-4 w-full max-w-2xl mt-2"
                      : "grid grid-cols-2 gap-4 sm:gap-5 w-full max-w-2xl mt-2"
                  }
                >
                  {current.options.map((opt) => {
                    const isAnswer = String(opt) === String(current.answer);
                    const isWrongTried = curTrack.wrongAttempts.some((w) => String(w) === String(opt));
                    let btnClass = "bg-sky-500 hover:bg-sky-600 text-white";
                    let badge: string | null = null;
                    if (isResolved && isAnswer) {
                      btnClass = "bg-emerald-500 text-white ring-4 ring-emerald-200";
                      badge = "✓";
                    } else if (isWrongTried) {
                      btnClass = "bg-rose-500 text-white ring-4 ring-rose-200 opacity-85";
                      badge = "✕";
                    } else if (isResolved) {
                      btnClass = "bg-sky-200 text-sky-900/50";
                    }
                    return (
                      <button
                        key={String(opt)}
                        disabled={isResolved || isWrongTried}
                        onClick={() => void handleAnswer(opt)}
                        className={`py-3.5 px-3 rounded-2xl font-extrabold shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 ${btnClass}`}
                      >
                        {COMPARE_OPTION_META[String(opt)] ? (
                          <div className="flex flex-col items-center leading-tight">
                            <span className="text-2xl sm:text-3xl font-black">{opt}</span>
                            <span className="text-[11px] sm:text-xs font-bold opacity-90 mt-0.5">
                              {COMPARE_OPTION_META[String(opt)].label} · {COMPARE_OPTION_META[String(opt)].hint}
                            </span>
                          </div>
                        ) : (
                          <span className="text-lg sm:text-xl">{opt}</span>
                        )}
                        {badge && <span className="text-xl">{badge}</span>}
                      </button>
                    );
                  })}
                </div>
              ))}
            />
          ) : (
            <QuizSections
              key={index}
              question={(
                <K123Games
                  question={current}
                  feedback={feedback}
                  selectedOption={selectedOption}
                  wrongAttempts={curTrack.wrongAttempts}
                  onAnswer={handleAnswer}
                />
              )}
              answer={(current.options && !hasK123OwnAnswer(current) && (
                <div className="grid grid-cols-2 gap-4 w-full max-w-lg mt-2">
                  {current.options.map((opt) => {
                    const isAnswer = String(opt) === String(current.answer);
                    const isWrongTried = curTrack.wrongAttempts.some((w) => String(w) === String(opt));
                    let btnClass = "bg-sky-500 hover:bg-sky-600 text-white";
                    let badge: string | null = null;
                    if (isResolved && isAnswer) {
                      btnClass = "bg-emerald-500 text-white ring-4 ring-emerald-200";
                      badge = "✓";
                    } else if (isWrongTried) {
                      btnClass = "bg-rose-500 text-white ring-4 ring-rose-200 opacity-85";
                      badge = "✕";
                    } else if (isResolved) {
                      btnClass = "bg-sky-200 text-sky-900/50";
                    }
                    return (
                      <button
                        key={String(opt)}
                        disabled={isResolved || isWrongTried}
                        onClick={() => void handleAnswer(opt)}
                        className={`py-3.5 sm:py-5 px-4 rounded-2xl border-b-4 font-extrabold text-2xl sm:text-3xl shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 ${btnClass} ${
                          isResolved && isAnswer ? "border-emerald-700" : isWrongTried ? "border-rose-700" : isResolved ? "border-transparent" : "border-sky-700"
                        }`}
                      >
                        <span>{opt}</span>
                        {badge && <span className="text-2xl sm:text-3xl">{badge}</span>}
                      </button>
                    );
                  })}
                </div>
              ))}
            />
          )}
        </div>
        <MathScratchpad
          open={showScratchpad && allowScratchpad}
          onClose={() => setShowScratchpad(false)}
          resetKey={`${quizLevel}-${selectedMode}-${index}`}
          promptSummary={current.prompt}
        />
        </div>
      </div>
    );
  }

  const subModes = getSubModes(activeActivity, selectedLevel);
  const levelSidebar = (
    <LevelSidebarMenu
      items={LEVELS}
      activeCode={selectedLevel}
      onSelect={setSelectedLevel}
      accent="sky"
    />
  );

  if (activeActivity === "mixed") {
    return (
      <LearningLayout
        breadcrumbs={[...breadcrumbs, { label: activityTitle }]}
        sidebar={levelSidebar}
        mobileSplitSidebar
        className="bg-gradient-to-b from-sky-50 to-indigo-50"
      >
        <StageMapView
          subject="math"
          selectedLevel={selectedLevel}
          userStars={user.stars}
          accentColor="sky"
          onStartStage={(lvl, stageCode, title) =>
            void startQuiz("", lvl, title, { levelCode: lvl, stageCode, title })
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
    <LearningLayout
      breadcrumbs={[...breadcrumbs, { label: activityTitle }]}
      sidebar={levelSidebar}
      mobileSplitSidebar
      className="bg-gradient-to-b from-sky-50 to-indigo-50"
    >
      {(() => {
        const renderCard = (m: SubModeItem) => (
          <button
            key={`${m.level}-${m.code || "mixed"}-${m.title}`}
            onClick={() => void startQuiz(m.code, m.level, m.title)}
            className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-xs hover:shadow-lg border-2 sm:border-3 border-sky-100 hover:border-sky-400 transition-all active:scale-95 flex items-center gap-3 text-left"
          >
            <div className="w-11 h-11 rounded-xl bg-sky-50 flex items-center justify-center text-2xl shrink-0">
              {m.emoji}
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm lg:text-base font-extrabold text-slate-800 leading-snug truncate">
                  {m.title}
                </h3>
                <span className="text-[10px] sm:text-[11px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 shrink-0">
                  {m.level}
                </span>
              </div>
              <p className="text-slate-500 text-xs truncate">{m.desc}</p>
            </div>
          </button>
        );

        const gridCls = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,235px),1fr))] gap-2.5 sm:gap-3.5";

        if (subModes.length === 0) {
          return (
            <div className="bg-white/95 rounded-3xl border-2 border-sky-100 p-8 text-center space-y-3 shadow-xs">
              <div className="text-4xl">📘</div>
              <p className="text-sm sm:text-base font-extrabold text-slate-700">
                当前学段在该专题下暂无专属内容
              </p>
              <button
                type="button"
                onClick={() => setSelectedLevel("ALL")}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs sm:text-sm active:scale-95 transition-all"
              >
                查看全部学段
              </button>
            </div>
          );
        }

        if (subModes.length <= 6 && selectedLevel !== "ALL") {
          return <div className={gridCls}>{subModes.map(renderCard)}</div>;
        }

        if (selectedLevel === "ALL") {
          const groups = LEVELS.filter((l) => l.code !== "ALL")
            .map((lvl) => ({
              title: `${lvl.label} ${lvl.sub}`,
              items: subModes.filter((m) => m.level === lvl.code),
            }))
            .filter((g) => g.items.length > 0);
          return (
            <div className="space-y-6">
              {groups.map((g) => (
                <div key={g.title} className="space-y-3">
                  <div className="text-sm font-extrabold text-sky-800 bg-sky-100/80 inline-block px-3.5 py-1 rounded-full">
                    {g.title}（{g.items.length}）
                  </div>
                  <div className={gridCls}>{g.items.map(renderCard)}</div>
                </div>
              ))}
            </div>
          );
        }

        const lifeCodes = new Set(["clock_read", "money_shop", "thinking_ch06", "thinking_ch18"]);
        if (activeActivity === "logic_life") {
          const lifeItems = subModes.filter((m) => lifeCodes.has(m.code));
          const logicItems = subModes.filter((m) => !lifeCodes.has(m.code));
          return (
            <div className="space-y-6">
              {lifeItems.length > 0 && (
                <div className="space-y-3">
                  <div className="text-sm font-extrabold text-cyan-800 bg-cyan-100/80 inline-block px-3.5 py-1 rounded-full">
                    🕰️ 生活数学应用（{lifeItems.length}）
                  </div>
                  <div className={gridCls}>{lifeItems.map(renderCard)}</div>
                </div>
              )}
              {logicItems.length > 0 && (
                <div className="space-y-3">
                  <div className="text-sm font-extrabold text-purple-800 bg-purple-100/80 inline-block px-3.5 py-1 rounded-full">
                    🧠 逻辑益智推理（{logicItems.length}）
                  </div>
                  <div className={gridCls}>{logicItems.map(renderCard)}</div>
                </div>
              )}
            </div>
          );
        }

        const basicItems = subModes.slice(0, Math.ceil(subModes.length / 2));
        const advItems = subModes.slice(Math.ceil(subModes.length / 2));
        return (
          <div className="space-y-6">
            <div className="space-y-3">
              <div className="text-sm font-extrabold text-sky-800 bg-sky-100/80 inline-block px-3.5 py-1 rounded-full">
                核心基础练习（{basicItems.length}）
              </div>
              <div className={gridCls}>{basicItems.map(renderCard)}</div>
            </div>
            <div className="space-y-3">
              <div className="text-sm font-extrabold text-emerald-800 bg-emerald-100/80 inline-block px-3.5 py-1 rounded-full">
                进阶拓展练习（{advItems.length}）
              </div>
              <div className={gridCls}>{advItems.map(renderCard)}</div>
            </div>
          </div>
        );
      })()}
    </LearningLayout>
  );
}
