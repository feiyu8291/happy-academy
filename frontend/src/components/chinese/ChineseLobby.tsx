export type ChineseActivityType = "mixed" | "pinyin" | "poetry_quiz" | "poetry_read" | "hanzi";

interface Props {
  onSelectActivity: (type: ChineseActivityType) => void;
}

const CHINESE_CARDS: {
  key: ChineseActivityType;
  title: string;
  desc: string;
  emoji: string;
  border: string;
}[] = [
  { key: "mixed", title: "综合闯关", desc: "拼音·古诗·识字", emoji: "🌟", border: "border-rose-200 hover:border-rose-400" },
  { key: "pinyin", title: "拼音乐园", desc: "声调·声母·韵母拼读", emoji: "🎵", border: "border-amber-200 hover:border-amber-400" },
  { key: "poetry_read", title: "155首古诗词库", desc: "注音·朗读·诗意", emoji: "📜", border: "border-emerald-200 hover:border-emerald-400" },
  { key: "poetry_quiz", title: "诗词游戏闯关", desc: "挖空背诵·诗句接龙", emoji: "🏮", border: "border-sky-200 hover:border-sky-400" },
  { key: "hanzi", title: "趣味识字", desc: "象形汉字·看图听音", emoji: "✍️", border: "border-purple-200 hover:border-purple-400" },
];

export function ChineseLobby({ onSelectActivity }: Props) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-3 sm:gap-4">
        {CHINESE_CARDS.map((c) => (
          <button
            key={c.key}
            onClick={() => onSelectActivity(c.key)}
            className={`bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 shadow-xs hover:shadow-lg border-2 sm:border-3 ${c.border} transition-all active:scale-95 flex items-center gap-3 text-left min-h-[72px] sm:min-h-[84px]`}
          >
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-rose-50 flex items-center justify-center text-2xl shrink-0">
              {c.emoji}
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <h2 className="text-sm lg:text-base font-extrabold text-slate-800 leading-snug truncate">
                {c.title}
              </h2>
              <p className="text-slate-500 text-xs truncate">{c.desc}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
