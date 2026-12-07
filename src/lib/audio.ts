"use client";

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

export function playKiswahiliVoice(
  text: string,
  options?: {
    audioUrl?: string | null;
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
        const swahiliVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith("sw")) ||
          voices.find((v) => v.lang.toLowerCase().includes("ke")) ||
          voices.find((v) => v.lang.toLowerCase().startsWith("en-gb")) ||
          voices[0];

        if (swahiliVoice) {
          utterance.voice = swahiliVoice;
          utterance.lang = swahiliVoice.lang;
        } else {
          utterance.lang = "sw-KE";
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
        // Fall through to timed chime simulation
      }
    }

    // Fallback when browser has no speech engine
    options?.onStart?.();
    playTactileTone("chime");
    fallbackTimer = setTimeout(finish, Math.max(2500, Math.min(7000, text.length * 45)));
  };

  // If user recorded a real maternal audio data/blob URL (Sauti ya Mama), play it directly
  if (options?.audioUrl && (options.audioUrl.startsWith("data:audio") || options.audioUrl.startsWith("blob:"))) {
    activeAudio = new Audio(options.audioUrl);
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

export function buildSwahiliReportCopy(params: {
  parentName: string;
  childName: string;
  skillArea: string;
  status: "Emerging" | "Developing" | "Mastered";
  levelUpSuggested: boolean;
  nextLevel?: string;
}): { swahili: string; english: string } {
  const firstParent = params.parentName.split(" ")[0];
  const skillSw =
    params.skillArea === "Counting"
      ? "kuhesabu vifuniko vya chupa na matunda ya sokoni (Soko Count)"
      : params.skillArea === "Letter Sounds"
      ? "kutamka sauti za Herufi za Matunda"
      : "kuzungumza na kusalimiana sokoni (Oral Language)";

  if (params.status === "Mastered") {
    const levelUpSw = params.levelUpSuggested
      ? ` Hongera! ${params.childName} amefaulu mara tatu mfululizo na yuko tayari kupanda hadi hatua ya ${params.nextLevel ?? "inayofuata"}.`
      : "";
    const levelUpEn = params.levelUpSuggested
      ? ` Congratulations! ${params.childName} achieved Mastered three times in a row and is ready to move up to ${params.nextLevel ?? "the next level"}.`
      : "";

    return {
      swahili: `Habari Mama ${params.childName}, ${firstParent}. Hii ni ripoti ya Soko Nest Wakulima. Leo ${params.childName} amefaulu kabisa katika ${skillSw}, na amekula uji wake wote wa saa nne.${levelUpSw} Asante kwa kuamini Soko Nest.`,
      english: `Hello ${firstParent} (Mama ${params.childName}). This is your Soko Nest Wakulima voice report. Today ${params.childName} achieved Mastered in ${params.skillArea} and finished their 10:00 AM fortified porridge.${levelUpEn} Thank you for trusting Soko Nest.`,
    };
  }

  if (params.status === "Developing") {
    return {
      swahili: `Habari ${firstParent}. Hii ni ripoti ya Soko Nest Wakulima. Leo ${params.childName} anaendelea vizuri sana katika ${skillSw}, amecheza na kupumzika salama. Tukutane wakati wa kuchukua mtoto.`,
      english: `Hello ${firstParent}. This is your Soko Nest Wakulima voice report. Today ${params.childName} is Developing steadily in ${params.skillArea}, played well, and rested safely. See you at pickup.`,
    };
  }

  return {
    swahili: `Habari ${firstParent}. Hii ni ripoti ya Soko Nest Wakulima. Leo ${params.childName} ameanza kujifunza ${skillSw} kwa furaha, na mwalimu anamsaidia hatua kwa hatua. Mtoto yuko salama.`,
    english: `Hello ${firstParent}. This is your Soko Nest Wakulima voice report. Today ${params.childName} is Emerging in ${params.skillArea} with joyful curiosity, guided step by step by the caregiver. Your child is safe.`,
  };
}
