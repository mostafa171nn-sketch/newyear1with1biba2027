"use client";

import { useEffect, useRef } from "react";

const AUDIO_SRC = "/Sia - Snowman.m4a";
const VOLUME = 0.4;
const AUDIO_ID = "background-audio";

export function unlockBackgroundAudio() {
  if (typeof document === "undefined") return;
  const audio = document.getElementById(AUDIO_ID) as HTMLAudioElement | null;
  if (!audio || !audio.paused) return;
  void audio.play().catch(() => {});
}

export default function BackgroundAudio() {
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = VOLUME;

    const tryPlay = () => {
      if (audio.paused) {
        void audio.play().catch(() => {});
      }
    };

    tryPlay();
    const unlock = () => {
      tryPlay();
      if (!audio.paused) {
        document.removeEventListener("click", unlock);
        document.removeEventListener("touchstart", unlock);
      }
    };
    document.addEventListener("click", unlock, { passive: true });
    document.addEventListener("touchstart", unlock, { passive: true });
    return () => {
      document.removeEventListener("click", unlock);
      document.removeEventListener("touchstart", unlock);
    };
  }, []);

  return <audio id={AUDIO_ID} ref={audioRef} src={AUDIO_SRC} loop preload="none" playsInline />;
}