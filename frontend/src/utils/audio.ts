import { api } from "../api";

let currentAudio: HTMLAudioElement | null = null;
let activeFetchController: AbortController | null = null;
let activeSpeechSeq = 0;
const audioUrlCache = new Map<string, string>();
const MAX_MEMORY_URLS = 300;
let ttsOfflineUntil = 0;
let speechLoadingCount = 0;
const speechLoadingListeners = new Set<(loading: boolean) => void>();

function setMemoryUrlCache(key: string, url: string): void {
  if (audioUrlCache.has(key)) {
    audioUrlCache.delete(key);
  } else if (audioUrlCache.size >= MAX_MEMORY_URLS) {
    const oldest = audioUrlCache.keys().next().value;
    if (oldest !== undefined) audioUrlCache.delete(oldest);
  }
  audioUrlCache.set(key, url);
}

function updateSpeechLoading(delta: number): void {
  const prev = speechLoadingCount > 0;
  speechLoadingCount = Math.max(0, speechLoadingCount + delta);
  const next = speechLoadingCount > 0;
  if (prev !== next) {
    speechLoadingListeners.forEach((cb) => cb(next));
  }
}

export function subscribeSpeechLoading(cb: (loading: boolean) => void): () => void {
  speechLoadingListeners.add(cb);
  cb(speechLoadingCount > 0);
  return () => {
    speechLoadingListeners.delete(cb);
  };
}

/**
 * Preload TTS audio URL in the background so clicking play is instant.
 */
export async function preloadSpeech(text: string, lang: "en" | "zh" = "en"): Promise<void> {
  const key = `${lang}:${text.trim()}`;
  if (!text.trim() || audioUrlCache.has(key) || Date.now() < ttsOfflineUntil) return;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const token = localStorage.getItem("kids_study_token");
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch("/api/english/tts", {
        method: "POST",
        headers,
        body: JSON.stringify({ text, lang }),
        signal: controller.signal,
      });
      if (res.ok) {
        const data = (await res.json()) as { audio_url: string | null };
        if (data.audio_url) setMemoryUrlCache(key, data.audio_url);
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Ignore background preload failure
  }
}

/**
 * Play speech audio on user gesture (iPad Safari compatible).
 * Uses in-memory URL cache + short timeout + instant browser fallback.
 */
export function stopSpeech(): void {
  activeSpeechSeq += 1;
  if (activeFetchController) {
    activeFetchController.abort();
    activeFetchController = null;
  }
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export async function playSpeech(text: string, lang: "en" | "zh" = "en", directAudioUrl?: string): Promise<void> {
  return _playSpeechInternal(text, lang, false, directAudioUrl);
}

export async function playSpeechAndWait(text: string, lang: "en" | "zh" = "en", directAudioUrl?: string): Promise<void> {
  return _playSpeechInternal(text, lang, true, directAudioUrl);
}

async function _playSpeechInternal(
  text: string,
  lang: "en" | "zh",
  waitForEnd: boolean,
  directAudioUrl?: string
): Promise<void> {
  const seq = ++activeSpeechSeq;
  const key = `${lang}:${text.trim()}`;
  try {
    if (activeFetchController) {
      activeFetchController.abort();
      activeFetchController = null;
    }
    if (currentAudio) {
      currentAudio.pause();
      currentAudio = null;
    }

    let url = directAudioUrl || audioUrlCache.get(key);
    if (!url && Date.now() >= ttsOfflineUntil) {
      updateSpeechLoading(1);
      const controller = new AbortController();
      activeFetchController = controller;
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const token = localStorage.getItem("kids_study_token");
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch("/api/english/tts", {
          method: "POST",
          headers,
          body: JSON.stringify({ text, lang }),
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as { audio_url: string | null };
          if (data.audio_url) {
            url = data.audio_url;
            setMemoryUrlCache(key, url);
          }
        }
      } catch {
        if (controller.signal.aborted && seq !== activeSpeechSeq) return;
      } finally {
        clearTimeout(timer);
        if (activeFetchController === controller) activeFetchController = null;
        updateSpeechLoading(-1);
      }
    }

    if (seq !== activeSpeechSeq) return;

    if (url) {
      const audio = new Audio(url);
      currentAudio = audio;
      if (!waitForEnd) {
        await audio.play();
        return;
      }
      await new Promise<void>((resolve) => {
        const guard = window.setTimeout(resolve, 8000);
        const finish = () => {
          window.clearTimeout(guard);
          resolve();
        };
        audio.onended = finish;
        audio.onerror = finish;
        audio.onpause = finish;
        audio.play().catch(finish);
      });
      return;
    }
  } catch {
    // Fallback below
  }

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === "zh" ? "zh-CN" : "en-US";
    utter.rate = 0.9;
    if (!waitForEnd) {
      window.speechSynthesis.speak(utter);
      return;
    }
    await new Promise<void>((resolve) => {
      const guard = window.setTimeout(resolve, 8000);
      const finish = () => {
        window.clearTimeout(guard);
        resolve();
      };
      utter.onend = finish;
      utter.onerror = finish;
      window.speechSynthesis.speak(utter);
    });
  }
}

/**
 * Simple Web Audio API chime for immediate positive/gentle feedback without external files.
 */
export function playFeedbackTone(success: boolean): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (success) {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08);
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.16);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
    } else {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      osc.frequency.setValueAtTime(240, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.28);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    }
  } catch {
    // Ignore audio errors
  }
}

/**
 * Play an instant Mandarin 4-tone pitch contour glide (0ms latency).
 * toneIndex: 0=1st(flat), 1=2nd(rising), 2=3rd(dipping), 3=4th(falling)
 */
export function playToneContour(toneIndex: number): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "sine";

    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.16, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.42);

    if (toneIndex === 0) {
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.linearRampToValueAtTime(320, t + 0.4);
    } else if (toneIndex === 1) {
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.linearRampToValueAtTime(360, t + 0.4);
    } else if (toneIndex === 2) {
      osc.frequency.setValueAtTime(230, t);
      osc.frequency.linearRampToValueAtTime(165, t + 0.2);
      osc.frequency.linearRampToValueAtTime(270, t + 0.4);
    } else {
      osc.frequency.setValueAtTime(370, t);
      osc.frequency.linearRampToValueAtTime(180, t + 0.4);
    }
    osc.start(t);
    osc.stop(t + 0.43);
  } catch {
    // Ignore
  }
}
