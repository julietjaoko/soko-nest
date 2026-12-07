"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, RotateCcw, Volume2 } from "lucide-react";
import { playKiswahiliVoice, playTactileTone, SpeechHandle } from "@/lib/audio";
import { MarketArtSvg, MarketItemKind } from "./MarketArtSvg";

interface SokoCountRound {
  item: MarketItemKind;
  pluralSw: string;
  count: number;
  countWordSw: string;
  options: number[];
}

const ROUNDS: SokoCountRound[] = [
  { item: "nyanya", pluralSw: "nyanya", count: 3, countWordSw: "tatu", options: [2, 3, 4, 5] },
  { item: "kifuniko", pluralSw: "vifuniko", count: 5, countWordSw: "tano", options: [3, 4, 5, 6] },
  { item: "embe", pluralSw: "maembe", count: 4, countWordSw: "nne", options: [2, 3, 4, 5] },
  { item: "parachichi", pluralSw: "parachichi", count: 2, countWordSw: "mbili", options: [1, 2, 3, 4] },
  { item: "ndizi", pluralSw: "ndizi", count: 6, countWordSw: "sita", options: [4, 5, 6, 7] },
];

interface SokoCountGameProps {
  childName: string;
  muted: boolean;
  locked: boolean;
  onRoundComplete?: (score: number, total: number) => void;
}

export function SokoCountGame({
  childName,
  muted,
  locked,
  onRoundComplete,
}: SokoCountGameProps) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<"idle" | "correct" | "try_again">("idle");
  const [finished, setFinished] = useState(false);
  const speechRef = useRef<SpeechHandle | null>(null);

  const current = ROUNDS[roundIdx];

  const speakPrompt = (text: string) => {
    if (muted) return;
    speechRef.current?.stop();
    speechRef.current = playKiswahiliVoice(text, { rate: 0.9 });
  };

  useEffect(() => {
    if (!locked && !finished && current) {
      speakPrompt(`Hesabu ${current.pluralSw}. Kuna ${current.pluralSw} ngapi?`);
    }
    return () => {
      speechRef.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundIdx, finished, locked]);

  const handleChoose = (num: number) => {
    if (locked || finished || feedback === "correct") return;

    if (num === current.count) {
      playTactileTone("chime");
      setFeedback("correct");
      const nextScore = score + 1;
      setScore(nextScore);
      speakPrompt(`Hongera ${childName}! ${current.pluralSw} ${current.countWordSw}!`);

      setTimeout(() => {
        if (roundIdx + 1 >= ROUNDS.length) {
          setFinished(true);
          onRoundComplete?.(nextScore, ROUNDS.length);
        } else {
          setRoundIdx((i) => i + 1);
          setFeedback("idle");
        }
      }, 1150);
    } else {
      playTactileTone("tap");
      setFeedback("try_again");
      speakPrompt(`Jaribu tena ${childName}. Hesabu ${current.pluralSw} moja, mbili, tatu.`);
    }
  };

  const handleRestart = () => {
    setRoundIdx(0);
    setScore(0);
    setFeedback("idle");
    setFinished(false);
  };

  if (finished) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-[#BBF7D0] bg-[#F0F7F4] p-8 text-center space-y-4">
        <CheckCircle2 className="h-12 w-12 text-[#0F5132]" />
        <div>
          <h3 className="text-xl font-bold text-[#0F5132]">Hongera, {childName}!</h3>
          <p className="mt-1 text-sm text-[#475569]">
            Completed Soko Count ({score}/{ROUNDS.length} market baskets counted in Kiswahili).
          </p>
        </div>
        <button
          type="button"
          onClick={handleRestart}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#0F5132] px-6 text-sm font-semibold text-white hover:bg-[#0B3D26]"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Play Another Round</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Progress Dots + Audio Prompt Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {ROUNDS.map((_, i) => (
            <span
              key={i}
              className={`h-3 w-8 rounded-full transition-colors ${
                i < roundIdx
                  ? "bg-[#0F5132]"
                  : i === roundIdx
                  ? "bg-[#C25934]"
                  : "bg-[#E2E8F0]"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            speakPrompt(`Hesabu ${current.pluralSw}. Kuna ${current.pluralSw} ngapi?`)
          }
          className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-[#0F5132] bg-[#F0F7F4] px-4 text-sm font-semibold text-[#0F5132] hover:bg-[#E2EFEA]"
        >
          <Volume2 className="h-5 w-5" />
          <span>Sikiliza Swali (Kiswahili)</span>
        </button>
      </div>

      {/* Market Basket Pictorial Stage (Non-Text Friendly) */}
      <div
        className={`flex min-h-[190px] flex-wrap items-center justify-center gap-5 rounded-xl border-2 p-6 transition-colors ${
          feedback === "correct"
            ? "border-[#0F5132] bg-[#ECFDF5]"
            : feedback === "try_again"
            ? "border-[#C25934] bg-[#FDF4F0]"
            : "border-[#E2E8F0] bg-[#FAF9F6]"
        }`}
      >
        {Array.from({ length: current.count }).map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => playTactileTone("tap")}
            aria-label={`Count item ${idx + 1}`}
            className="flex h-20 w-20 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white transition-transform active:scale-95"
          >
            <MarketArtSvg kind={current.item} className="h-14 w-14" />
          </button>
        ))}
      </div>

      {/* Tactile Number Choices with Dot Cues for Non-Readers */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {current.options.map((num) => (
          <button
            key={num}
            type="button"
            disabled={locked}
            onClick={() => handleChoose(num)}
            className="flex min-h-[84px] flex-col items-center justify-center gap-2 rounded-xl border-2 border-[#E2E8F0] bg-white px-4 py-3 text-[#1E293B] transition-colors hover:border-[#0F5132] hover:bg-[#F0F7F4] active:scale-[0.98]"
          >
            <span className="font-mono-num text-3xl font-bold leading-none">{num}</span>
            <div className="flex flex-wrap justify-center gap-1" aria-hidden="true">
              {Array.from({ length: num }).map((_, d) => (
                <span key={d} className="h-2 w-2 rounded-full bg-[#C25934]" />
              ))}
            </div>
          </button>
        ))}
      </div>

      {feedback !== "idle" && (
        <p
          className={`text-center text-sm font-semibold ${
            feedback === "correct" ? "text-[#0F5132]" : "text-[#C25934]"
          }`}
        >
          {feedback === "correct"
            ? `Hongera! Kuna ${current.pluralSw} ${current.countWordSw} (${current.count}).`
            : "Jaribu tena — gusa kila tunda uhesabu taratibu!"}
        </p>
      )}
    </div>
  );
}
