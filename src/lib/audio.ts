"use client";

import { MasteryStatus, SkillArea } from "./types";

export type ToneKind = "tap" | "confirm" | "ring" | "alert" | "chime";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!sharedAudioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
  }
  if (sharedAudioCtx && sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => undefined);
  }
  return sharedAudioCtx;
}

export function playTactileTone(kind: ToneKind): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const scheduleBeep = (freq: number, start: number, duration: number, gainPeak = 0.08) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === "alert" ? "sawtooth" : "sine";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  };

  if (kind === "tap") {
    scheduleBeep(620, now, 0.045, 0.04);
  } else if (kind === "confirm") {
    scheduleBeep(523.25, now, 0.1, 0.07);
    scheduleBeep(659.25, now + 0.11, 0.14, 0.07);
  } else if (kind === "chime") {
    scheduleBeep(587.33, now, 0.1, 0.06);
    scheduleBeep(783.99, now + 0.1, 0.16, 0.06);
  } else if (kind === "ring") {
    scheduleBeep(440, now, 0.18, 0.06);
    scheduleBeep(480, now + 0.22, 0.18, 0.06);
  } else if (kind === "alert") {
    scheduleBeep(240, now, 0.16, 0.08);
    scheduleBeep(195, now + 0.18, 0.22, 0.08);
  }
}

export interface SpeechHandle {
  stop: () => void;
}

// Used strictly on /tablet for 30-second caregiver coaching prompts (100% screen-free for children)
export function playCaregiverCoachingAudio(
  text: string,
  options?: {
    mp3Url?: string | null;
    lang?: "sw" | "en";
    rate?: number;
    onStart?: () => void;
    onEnd?: () => void;
  }
): SpeechHandle {
  if (typeof window === "undefined") {
    return { stop: () => undefined };
  }

  let activeAudio: HTMLAudioElement | null = null;
  let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
  let cancelled = false;

  const finish = () => {
    if (!cancelled) {
      options?.onEnd?.();
    }
  };

  const speakText = () => {
    if (cancelled) return;
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        const voices = window.speechSynthesis.getVoices();
        const preferSw = (options?.lang ?? "sw") === "sw";
        const selectedVoice = preferSw
          ? voices.find((v) => v.lang.toLowerCase().startsWith("sw")) ||
            voices.find((v) => v.lang.toLowerCase().includes("ke")) ||
            voices.find((v) => v.lang.toLowerCase().startsWith("en-gb")) ||
            voices[0]
          : voices.find((v) => v.lang.toLowerCase().startsWith("en-gb")) ||
            voices.find((v) => v.lang.toLowerCase().startsWith("en")) ||
            voices[0];

        if (selectedVoice) {
          utterance.voice = selectedVoice;
          utterance.lang = selectedVoice.lang;
        } else {
          utterance.lang = preferSw ? "sw-KE" : "en-KE";
        }
        utterance.rate = options?.rate ?? 0.92;
        utterance.pitch = 1.0;

        utterance.onstart = () => {
          if (!cancelled) options?.onStart?.();
        };
        utterance.onend = finish;
        utterance.onerror = finish;

        options?.onStart?.();
        window.speechSynthesis.speak(utterance);
        return;
      } catch {
        // Fall through to timed tone simulation
      }
    }

    options?.onStart?.();
    playTactileTone("chime");
    fallbackTimer = setTimeout(finish, Math.max(2500, Math.min(7000, text.length * 45)));
  };

  if (options?.mp3Url) {
    activeAudio = new Audio(options.mp3Url);
    activeAudio.onplay = () => {
      if (!cancelled) options?.onStart?.();
    };
    activeAudio.onended = finish;
    activeAudio.onerror = speakText;
    activeAudio.play().catch(speakText);
  } else {
    speakText();
  }

  return {
    stop: () => {
      cancelled = true;
      if (activeAudio) {
        activeAudio.pause();
        activeAudio.currentTime = 0;
      }
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      options?.onEnd?.();
    },
  };
}

// Concise plain-Kiswahili SMS (<160 chars) to keep hub SMS costs under KES 500/month
export function buildSwahiliProgressSms(params: {
  childName: string;
  skillArea: SkillArea;
  status: MasteryStatus;
  levelUpSuggested: boolean;
  nextLevel?: string;
}): string {
  const activityLabel =
    params.skillArea === "Counting"
      ? "Soko Count (1-10)"
      : params.skillArea === "Letter Sounds"
      ? "Herufi za Matunda"
      : "Mazungumzo ya Soko";

  if (params.status === "Mastered") {
    const levelNote = params.levelUpSuggested
      ? ` Hongera! Tayari kupanda hadi ${params.nextLevel ?? "Bloom"}!`
      : "";
    return `Soko Nest: ${params.childName} amemaliza ${activityLabel} leo!${levelNote}`;
  }

  if (params.status === "Developing") {
    return `Soko Nest: ${params.childName} anaendelea vizuri katika ${activityLabel} leo na amekula uji wake.`;
  }

  return `Soko Nest: ${params.childName} ameanza kujifunza ${activityLabel} kwa furaha leo. Mtoto yuko salama.`;
}
