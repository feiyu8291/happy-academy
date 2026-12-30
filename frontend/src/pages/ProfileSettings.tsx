import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Save, Trash2, Volume2 } from "lucide-react";
import { api } from "../api";
import type { CurriculumMap, EnglishWord, User } from "../types";
import { playSpeech } from "../utils/audio";

const AVATARS = ["🐭", "🐮", "🐯", "🐰", "🐲", "🐍", "🐴", "🐑", "🐵", "🐔", "🐶", "🐷"];

interface Props {
  user: User;
  curriculum: CurriculumMap;
  onBack: () => void;
  onUserUpdated: (user: User) => void;
}

export function ProfileSettings({ user, curriculum, onBack, onUserUpdated }: Props) {
  const [unlocked, setUnlocked] = useState(false);
  const [challenge] = useState(() => {
    const a = 12 + Math.floor(Math.random() * 15);
    const b = 11 + Math.floor(Math.random() * 15);
    return { a, b, ans: a + b };
  });
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);

  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(user.avatar);
  const [dailyLimit, setDailyLimit] = useState(user.daily_limit);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saveMsg, setSaveMsg] = useState("");
  const [saveErr, setSaveErr] = useState("");

  const [words, setWords] = useState<EnglishWord[]>([]);
  const [activeTab, setActiveTab] = useState<"account" | "words">("account");
  const [newWord, setNewWord] = useState({
    level_code: "K1",
    category: "日常 Life",
    word: "",
    meaning_zh: "",
    example_sentence: "",
    emoji: "🌟",
  });

  useEffect(() => {
    if (unlocked) {
      void api.getWords().then(setWords);
    }
  }, [unlocked]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(pinInput.trim()) === challenge.ans) {
      setUnlocked(true);
      setPinError(false);
    } else {
      setPinError(true);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMsg("");
    setSaveErr("");
    try {
      const updated = await api.updateMe({
        name,
        avatar,
        daily_limit: dailyLimit,
        ...(newPassword ? { old_password: oldPassword, new_password: newPassword } : {}),
      });
      onUserUpdated(updated);
      setOldPassword("");
      setNewPassword("");
      setSaveMsg("个人资料已保存！");
    } catch (err) {
      setSaveErr(err instanceof Error ? err.message : "保存失败");
    }
  };

  const handleAddWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.word.trim() || !newWord.meaning_zh.trim()) return;
    await api.createWord(newWord);
    setNewWord({ ...newWord, word: "", meaning_zh: "", example_sentence: "" });
    setWords(await api.getWords());
  };

  const handleDeleteWord = async (id: number) => {
    await api.deleteWord(id);
    setWords((prev) => prev.filter((w) => w.id !== id));
  };

  if (!unlocked) {
    return (
      <div className="min-h-[calc(100dvh-10rem)] flex flex-col items-center justify-center p-4 bg-slate-50">
        <form onSubmit={handleUnlock} className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg max-w-sm w-full border border-slate-100">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 mb-1.5">家长验证锁</h2>
          <p className="text-slate-500 text-xs sm:text-sm mb-4">请计算以下算式解锁设置：</p>
          <div className="text-3xl font-extrabold text-center text-sky-600 mb-4">
            {challenge.a} + {challenge.b} = ?
          </div>
          <input
            type="number"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="输入结果"
            className="w-full px-4 py-3 rounded-xl border border-slate-300 text-center text-xl font-bold mb-3"
            autoFocus
          />
          {pinError && <p className="text-rose-500 text-sm text-center mb-3">答案不对，请重试</p>}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex-1 py-3 rounded-xl bg-slate-100 font-bold text-slate-700"
            >
              返回
            </button>
            <button type="submit" className="flex-1 py-3 rounded-xl bg-sky-600 font-bold text-white">
              解锁
            </button>
          </div>
        </form>
      </div>
    );
  }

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
          <span className="text-xs font-bold text-slate-400">{user.phone}</span>
        </div>

        <div className="grid grid-cols-2 gap-1 bg-slate-200/70 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setActiveTab("account")}
            className={`py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all ${
              activeTab === "account" ? "bg-white text-sky-600 shadow-2xs" : "text-slate-500"
            }`}
          >
            账号设置
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("words")}
            className={`py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all ${
              activeTab === "words" ? "bg-white text-emerald-600 shadow-2xs" : "text-slate-500"
            }`}
          >
            专属英语词库
          </button>
        </div>

        {activeTab === "account" ? (
        <form onSubmit={handleSaveProfile} className="bg-white rounded-3xl p-4 sm:p-6 shadow-xs border border-slate-200 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <div>
              <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">昵称</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm sm:text-base"
                required
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">每轮练习题量：{dailyLimit} 题</label>
              <input
                type="range"
                min={5}
                max={20}
                step={5}
                value={dailyLimit}
                onChange={(e) => setDailyLimit(Number(e.target.value))}
                className="w-full mt-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-2">头像</label>
            <div className="grid grid-cols-6 gap-2 max-w-md">
              {AVATARS.map((a) => (
                <button
                  type="button"
                  key={a}
                  onClick={() => setAvatar(a)}
                  className={`h-11 rounded-xl text-2xl flex items-center justify-center border-2 transition-all ${
                    avatar === a ? "border-amber-400 bg-amber-100 scale-105" : "border-slate-200 bg-white"
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
            <div>
              <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">原密码（不改可留空）</label>
              <input
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">新密码</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={4}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          {saveMsg && <p className="text-emerald-600 text-xs sm:text-sm font-bold">{saveMsg}</p>}
          {saveErr && <p className="text-rose-600 text-xs sm:text-sm font-bold">{saveErr}</p>}

          <button
            type="submit"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-sky-600 text-white font-extrabold text-sm sm:text-base active:scale-95"
          >
            <Save className="w-4 h-4" />
            保存修改
          </button>
        </form>
        ) : (
        <section className="bg-white rounded-3xl p-4 sm:p-6 shadow-xs border border-slate-200 space-y-4">
          <form onSubmit={handleAddWord} className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
            <select
              value={newWord.level_code}
              onChange={(e) => setNewWord({ ...newWord, level_code: e.target.value })}
              className="px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
            >
              <option value="K1">K1 小班</option>
              <option value="K2">K2 中班</option>
              <option value="K3">K3 大班</option>
              <option value="G1">G1 一年级</option>
              <option value="G2">G2 二年级</option>
            </select>
            <input
              placeholder="英文单词"
              value={newWord.word}
              onChange={(e) => setNewWord({ ...newWord, word: e.target.value })}
              className="px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
              required
            />
            <input
              placeholder="中文释义"
              value={newWord.meaning_zh}
              onChange={(e) => setNewWord({ ...newWord, meaning_zh: e.target.value })}
              className="px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
              required
            />
            <input
              placeholder="Emoji"
              value={newWord.emoji}
              onChange={(e) => setNewWord({ ...newWord, emoji: e.target.value })}
              className="px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              placeholder="分类"
              value={newWord.category}
              onChange={(e) => setNewWord({ ...newWord, category: e.target.value })}
              className="px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="flex items-center justify-center gap-1 bg-emerald-600 text-white font-bold rounded-xl py-2 px-3 text-sm"
            >
              <Plus className="w-4 h-4" />
              添加
            </button>
          </form>

          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {words.map((w) => (
              <div key={w.id} className="py-2.5 flex items-center justify-between text-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xl sm:text-2xl shrink-0">{w.emoji}</span>
                  <span className="font-bold text-slate-800 truncate">{w.word}</span>
                  <span className="text-slate-500 text-xs sm:text-sm truncate">{w.meaning_zh}</span>
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                    {w.owner_id ? "自建" : "系统"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void playSpeech(w.word, "en")}
                    className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  {w.owner_id === user.id && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteWord(w.id)}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
        )}
      </div>
    </div>
  );
}
