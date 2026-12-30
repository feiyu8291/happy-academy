import { useRef, useState } from "react";
import { playSpeech } from "../utils/audio";

export function useSpeech() {
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const seqRef = useRef(0);

  const speak = async (key: string, text: string, lang: "en" | "zh" = "zh", directAudioUrl?: string) => {
    const seq = ++seqRef.current;
    setLoadingKey(key);
    try {
      await playSpeech(text, lang, directAudioUrl);
    } finally {
      if (seqRef.current === seq) {
        setLoadingKey(null);
      }
    }
  };

  return { loadingKey, speak };
}
