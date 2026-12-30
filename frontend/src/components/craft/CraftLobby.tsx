import { CRAFT_CATEGORY_CARDS, CRAFT_TUTORIALS, type CraftCategory } from "../../data/craftTutorials";

interface Props {
  onSelectCategory: (cat: CraftCategory) => void;
}

export function CraftLobby({ onSelectCategory }: Props) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-3 sm:gap-4">
        {CRAFT_CATEGORY_CARDS.map((card) => {
          const items = CRAFT_TUTORIALS.filter((t) => t.category === card.key);
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => onSelectCategory(card.key)}
              className={`bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 shadow-xs hover:shadow-lg border-2 sm:border-3 ${card.color} transition-all active:scale-95 flex items-center gap-3 text-left min-h-[72px] sm:min-h-[84px]`}
            >
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-amber-50 flex items-center justify-center text-2xl shrink-0">
                {card.emoji}
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm lg:text-base font-extrabold text-slate-800 leading-snug truncate">
                    {card.title}
                  </h2>
                  <span className="text-[10px] sm:text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 shrink-0">
                    {items.length} 个
                  </span>
                </div>
                <p className="text-slate-500 text-xs truncate">{card.desc}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
