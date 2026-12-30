import { useState } from "react";
import { LogIn, UserPlus, X } from "lucide-react";
import {
  api,
  getSavedAccounts,
  removeSavedAccount,
  saveAccount,
  setStoredToken,
  type SavedAccount,
} from "../api";
import type { CurriculumMap, User } from "../types";

// 12 Chinese Zodiac avatars
const AVATARS = ["🐭", "🐮", "🐯", "🐰", "🐲", "🐍", "🐴", "🐑", "🐵", "🐔", "🐶", "🐷"];

interface Props {
  curriculum: CurriculumMap;
  onAuthenticated: (user: User) => void;
}

export function AuthPage({ onAuthenticated }: Props) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("🐭");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>(() => getSavedAccounts());

  const handleQuickLogin = async (acc: SavedAccount) => {
    setError("");
    setSubmitting(true);
    try {
      setStoredToken(acc.token);
      const user = await api.getMe();
      saveAccount(acc.token, user);
      onAuthenticated(user);
    } catch {
      setStoredToken(null);
      setSavedAccounts(removeSavedAccount(acc.id));
      setError(`${acc.name} 的登录已过期，请用手机号和密码重新登录`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const trimmedPhone = phone.trim();
    if (!/^1[3-9]\d{9}$/.test(trimmedPhone)) {
      setError("请输入正确的 11 位手机号码");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        const res = await api.login({ phone: trimmedPhone, password });
        setStoredToken(res.access_token);
        saveAccount(res.access_token, res.user);
        onAuthenticated(res.user);
      } else {
        if (!name.trim()) {
          setError("请输入小朋友昵称");
          setSubmitting(false);
          return;
        }
        const res = await api.register({
          phone: trimmedPhone,
          password,
          name: name.trim(),
          avatar,
          daily_limit: 10,
          subject_levels: { math: "K1", english: "K1", chinese: "K1" },
        });
        setStoredToken(res.access_token);
        saveAccount(res.access_token, res.user);
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "操作失败");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-gradient-to-b from-amber-50 via-orange-50 to-yellow-50">
      <div className="text-center mb-5">
        <img src="/favicon.svg" alt="快乐学园" className="w-16 h-16 mx-auto mb-3 rounded-2xl shadow-sm" />
        <h1 className="text-3xl font-extrabold text-slate-800">快乐学园</h1>
      </div>

      {savedAccounts.length > 0 && (
        <div className="w-full max-w-md bg-white/95 rounded-3xl p-4 shadow-sm border-2 border-amber-100 mb-4">
          <div className="text-xs font-extrabold text-slate-500 mb-2.5">快速登录</div>
          <div className="grid grid-cols-2 gap-2.5">
            {savedAccounts.map((acc) => (
              <div
                key={acc.id}
                className="relative flex items-center gap-2.5 p-2.5 rounded-2xl border-2 border-amber-100 bg-amber-50/40 hover:border-sky-300 hover:bg-sky-50/50 transition-all"
              >
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleQuickLogin(acc)}
                  className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
                >
                  <span className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-2xl shadow-xs shrink-0">
                    {acc.avatar}
                  </span>
                  <div className="min-w-0">
                    <div className="font-extrabold text-slate-800 text-sm truncate">{acc.name}</div>
                    <div className="text-[11px] text-amber-600 font-bold">⭐ {acc.stars}</div>
                  </div>
                </button>
                <button
                  type="button"
                  title="移除本机记录"
                  onClick={() => setSavedAccounts(removeSavedAccount(acc.id))}
                  className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-white shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="w-full max-w-md bg-white rounded-3xl p-7 shadow-lg border-2 border-amber-100">
        <div className="flex bg-slate-100 p-1 rounded-2xl mb-5">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`flex-1 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
              mode === "login" ? "bg-white text-sky-600 shadow-sm" : "text-slate-500"
            }`}
          >
            <LogIn className="w-4 h-4" />
            手机号登录
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className={`flex-1 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
              mode === "register" ? "bg-white text-emerald-600 shadow-sm" : "text-slate-500"
            }`}
          >
            <UserPlus className="w-4 h-4" />
            注册新账号
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-600 mb-1">手机号</label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={11}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              placeholder="请输入 11 位手机号码"
              className="w-full px-4 py-3 rounded-xl border border-slate-300"
              required
            />
          </div>

          {mode === "register" && (
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1">小朋友昵称</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="如 小明"
                className="w-full px-4 py-3 rounded-xl border border-slate-300"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-600 mb-1">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="至少 4 位字符"
              className="w-full px-4 py-3 rounded-xl border border-slate-300"
              required
              minLength={4}
            />
          </div>

          {mode === "register" && (
            <>
              <div>
                <label className="block text-sm font-semibold text-slate-600 mb-2">选择生肖头像（12 生肖）</label>
                <div className="grid grid-cols-6 gap-2">
                  {AVATARS.map((a) => (
                    <button
                      type="button"
                      key={a}
                      onClick={() => setAvatar(a)}
                      className={`h-11 rounded-xl text-2xl flex items-center justify-center border-2 transition-all ${
                        avatar === a
                          ? "border-amber-400 bg-amber-100 scale-105 shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-slate-400">
                新账号统一从 K1 起步，可通过日常练习、每日打卡或定级跳关升级。
              </p>
            </>
          )}

          {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-600 text-sm font-semibold">{error}</div>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-lg shadow active:scale-98 disabled:opacity-70"
          >
            {submitting ? "请稍候..." : mode === "login" ? "进入学园" : "注册并进入"}
          </button>
        </form>
      </div>
    </div>
  );
}
