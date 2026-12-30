export type EngActivityType =
  | "mixed"
  | "phonics_group"
  | "vocab_group"
  | "scenarios"
  | "words";

export type EngSubMode =
  | "phonics"
  | "phonics_spell"
  | "spell_blocks"
  | "listen_pick"
  | "sentence_fill"
  | "word_match"
  | "word_sort";

export interface EngSubModeItem {
  key: EngSubMode;
  group: "phonics_group" | "vocab_group";
  title: string;
  zhTitle: string;
  emoji: string;
  color: string;
}

export const ENG_ACTIVITY_CARDS: {
  key: EngActivityType;
  title: string;
  zhTitle: string;
  emoji: string;
  color: string;
}[] = [
  { key: "mixed", title: "Stage Challenge", zhTitle: "综合闯关", emoji: "🏆", color: "border-yellow-200 hover:border-yellow-400" },
  { key: "phonics_group", title: "Phonics & Spell", zhTitle: "拼读与拼写", emoji: "🔤", color: "border-teal-200 hover:border-teal-400" },
  { key: "vocab_group", title: "Vocabulary", zhTitle: "词汇听说与配对", emoji: "🎯", color: "border-sky-200 hover:border-sky-400" },
  { key: "scenarios", title: "Dialogues", zhTitle: "情景对话", emoji: "💬", color: "border-emerald-200 hover:border-emerald-400" },
  { key: "words", title: "Word Cards", zhTitle: "单词闪卡", emoji: "🃏", color: "border-purple-200 hover:border-purple-400" },
];

export const ENG_SUB_MODES: EngSubModeItem[] = [
  { key: "phonics", group: "phonics_group", title: "Phonics", zhTitle: "自然拼读", emoji: "🔤", color: "border-teal-200 hover:border-teal-400" },
  { key: "phonics_spell", group: "phonics_group", title: "Phonics Spell", zhTitle: "音素拼读", emoji: "🧩", color: "border-amber-200 hover:border-amber-400" },
  { key: "spell_blocks", group: "phonics_group", title: "Letter Spell", zhTitle: "字母拼写", emoji: "✏️", color: "border-orange-200 hover:border-orange-400" },
  { key: "listen_pick", group: "vocab_group", title: "Listen & Pick", zhTitle: "听音选词", emoji: "🔊", color: "border-sky-200 hover:border-sky-400" },
  { key: "sentence_fill", group: "vocab_group", title: "Sentence Fill", zhTitle: "语境填空", emoji: "🎯", color: "border-rose-200 hover:border-rose-400" },
  { key: "word_match", group: "vocab_group", title: "Word Match", zhTitle: "趣味连线", emoji: "🔗", color: "border-indigo-200 hover:border-indigo-400" },
  { key: "word_sort", group: "vocab_group", title: "Word Sort", zhTitle: "单词分类", emoji: "🧺", color: "border-cyan-200 hover:border-cyan-400" },
];

interface Props {
  onSelectType: (type: EngActivityType) => void;
}

export function EnglishLobby({ onSelectType }: Props) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-3 sm:gap-4">
        {ENG_ACTIVITY_CARDS.map((card) => (
          <button
            key={card.key}
            onClick={() => onSelectType(card.key)}
            className={`bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 shadow-xs hover:shadow-lg border-2 sm:border-3 ${card.color} transition-all active:scale-95 flex items-center gap-3 text-left min-h-[72px] sm:min-h-[84px]`}
          >
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-50 flex items-center justify-center text-2xl shrink-0">
              {card.emoji}
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <h2 className="text-sm lg:text-base font-extrabold text-slate-800 leading-snug truncate">
                {card.title}
              </h2>
              <p className="text-slate-500 text-xs font-semibold truncate">{card.zhTitle}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
