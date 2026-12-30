import { useEffect, useState } from "react";
import { BookX, Play } from "lucide-react";
import { api } from "../api";
import { WrongPracticeModal } from "../components/WrongPracticeModal";
import type { User, WrongBookItem } from "../types";

interface Props {
  user: User;
  onBack: () => void;
  onUserUpdated: (patch: { stars: number; subject_levels: Record<string, string> }) => void;
}

export function WrongBookPage({ user, onBack, onUserUpdated }: Props) {
  const [wrongItems, setWrongItems] = useState<WrongBookItem[]>([]);
  const [masteredCount, setMasteredCount] = useState(0);
  const [showWrongPractice, setShowWrongPractice] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadWrongBook = () => {
    setLoading(true);
    void api
      .getMyStats()
      .then((res) => {
        setWrongItems(res.wrong_items);
        setMasteredCount(res.mastered_count);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadWrongBook();
  }, []);

  return (
    <div className="min-h-[calc(100vh-104px)] p-4 sm:p-6 bg-slate-50">
      <div className="max-w-4xl mx-auto space-y-6">
        <h1 className="text-2xl font-extrabold text-slate-800">{user.name} 的错题本</h1>

        <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <BookX className="w-5 h-5 text-rose-500" />
              <h2 className="text-lg font-bold text-slate-800">
                待攻克 {wrongItems.length} 题 · 已掌握移除 {masteredCount} 题
              </h2>
            </div>
            {wrongItems.length > 0 && (
              <button
                onClick={() => setShowWrongPractice(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-sm shadow-xs active:scale-95"
              >
                <Play className="w-4 h-4" />
                开始错题针对性学习
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500 mb-3">
            每道错题连续答对 3 次即可标记为“已掌握”并自动移出错题本；中途答错将重置掌握进度。
          </p>

          {loading ? (
            <div className="py-8 text-center text-slate-400">正在加载错题本...</div>
          ) : wrongItems.length === 0 ? (
            <p className="text-slate-400 text-sm py-6 text-center">暂时没有待攻克的错题，继续保持哦！</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {wrongItems.map((item) => (
                <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold mr-2">
                      {item.subject === "math" ? "数学" : "英语"} · {item.level_code}
                    </span>
                    <span className="font-bold text-slate-800">
                      {String(item.question_payload.prompt || item.item_key)}
                    </span>
                    {item.question_payload.answer !== undefined && (
                      <span className="text-emerald-600 ml-2">
                        (答案: {String(item.question_payload.answer)})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold text-xs">
                      掌握 {item.streak_correct}/{item.target_streak}
                    </span>
                    <span className="text-rose-600 font-bold text-xs">错 {item.wrong_count} 次</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {showWrongPractice && wrongItems.length > 0 && (
        <WrongPracticeModal
          items={wrongItems}
          onClose={() => {
            setShowWrongPractice(false);
            loadWrongBook();
          }}
          onUpdated={(stars) => {
            onUserUpdated({ stars, subject_levels: user.subject_levels });
          }}
        />
      )}
    </div>
  );
}
