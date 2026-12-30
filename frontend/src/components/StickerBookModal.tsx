import { useState } from "react";
import { Lock, Sparkles, Volume2, X } from "lucide-react";
import { playSpeech } from "../utils/audio";

export interface StickerItem {
  id: string;
  emoji: string;
  name: string;
  minStars: number;
  fact: string;
}

export const STICKERS: StickerItem[] = [
  { id: "fox", emoji: "🦊", name: "机灵小狐狸", minStars: 5, fact: "小狐狸最喜欢在森林里数松果啦！" },
  { id: "panda", emoji: "🐼", name: "圆滚滚熊猫", minStars: 15, fact: "大熊猫每天都要吃好多竹子，还会数一二三！" },
  { id: "owl", emoji: "🦉", name: "博士猫头鹰", minStars: 30, fact: "猫头鹰博士最爱听小朋友背古诗！" },
  { id: "rocket", emoji: "🚀", name: "探索小火箭", minStars: 50, fact: "咻的一声，小火箭带你去太空数星星！" },
  { id: "dolphin", emoji: "🐬", name: "微笑海豚", minStars: 80, fact: "海豚在大海里用声音和朋友打招呼！" },
  { id: "unicorn", emoji: "🦄", name: "彩虹独角兽", minStars: 110, fact: "坚持每天学习的小朋友，就能遇见彩虹独角兽！" },
  { id: "dino", emoji: "🦕", name: "温和腕龙", minStars: 140, fact: "长脖子腕龙最擅长比高低、比长短！" },
  { id: "bee", emoji: "🐝", name: "勤劳小蜜蜂", minStars: 180, fact: "小蜜蜂每天勤劳采蜜，就像爱学习的你！" },
  { id: "planet", emoji: "🪐", name: "土星小环", minStars: 220, fact: "土星戴着一圈漂亮的圆形光环！" },
  { id: "octopus", emoji: "🐙", name: "八爪小章鱼", minStars: 270, fact: "小章鱼有 8 条腕足，可以一起做手工！" },
  { id: "dragon", emoji: "🐉", name: "幸运小神龙", minStars: 330, fact: "勇敢挑战难题的小朋友最棒啦！" },
  { id: "crown", emoji: "👑", name: "知识小王子", minStars: 400, fact: "恭喜你集齐了全部探索贴纸，太厉害啦！" },
];

interface Props {
  userId: number;
  stars: number;
  onClose: () => void;
}

export function StickerBookModal({ userId, stars, onClose }: Props) {
  const storageKey = `kids_study_buddy_sticker_${userId}`;
  const [buddyId, setBuddyId] = useState<string>(() => localStorage.getItem(storageKey) || "fox");
  const [activeTip, setActiveTip] = useState<StickerItem | null>(null);

  const unlockedCount = STICKERS.filter((s) => stars >= s.minStars).length;

  const handleSelectSticker = (st: StickerItem) => {
    if (stars < st.minStars) return;
    setBuddyId(st.id);
    localStorage.setItem(storageKey, st.id);
    setActiveTip(st);
    void playSpeech(`${st.name}。${st.fact}`, "zh");
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl flex flex-col max-h-[88vh] overflow-hidden border-4 border-amber-100">
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-amber-50/70">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-800">
                我的贴纸图鉴（{unlockedCount}/{STICKERS.length}）
              </h2>
              <p className="text-[11px] font-bold text-slate-500">收集星星自动解锁，不消耗星星</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="p-2 rounded-xl bg-white text-slate-500 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {activeTip && (
            <div className="rounded-2xl bg-sky-50 border border-sky-200 px-3.5 py-2.5 flex items-center gap-2.5 text-sky-900">
              <span className="text-2xl shrink-0">{activeTip.emoji}</span>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-extrabold">{activeTip.name}</div>
                <div className="text-xs font-semibold text-sky-700">{activeTip.fact}</div>
              </div>
              <Volume2 className="w-4 h-4 text-sky-500 shrink-0" />
            </div>
          )}

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 sm:gap-3">
            {STICKERS.map((st) => {
              const unlocked = stars >= st.minStars;
              const isBuddy = unlocked && buddyId === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => handleSelectSticker(st)}
                  className={`relative rounded-2xl p-3 border-2 flex flex-col items-center text-center transition-all ${
                    isBuddy
                      ? "bg-amber-50 border-amber-400 ring-2 ring-amber-200 shadow-xs"
                      : unlocked
                        ? "bg-white border-emerald-200 hover:border-emerald-400 active:scale-95"
                        : "bg-slate-50 border-slate-200 opacity-60 cursor-default"
                  }`}
                >
                  <span className={`text-3xl sm:text-4xl leading-none ${unlocked ? "" : "grayscale opacity-50"}`}>
                    {st.emoji}
                  </span>
                  <span className="text-[11px] font-extrabold text-slate-700 mt-2 truncate max-w-full">
                    {st.name}
                  </span>
                  <span className="text-[10px] font-bold mt-0.5 text-slate-400 flex items-center gap-0.5">
                    {unlocked ? (
                      isBuddy ? <span className="text-amber-600">当前伙伴</span> : "点击听故事"
                    ) : (
                      <>
                        <Lock className="w-2.5 h-2.5" />
                        {st.minStars} ⭐
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
