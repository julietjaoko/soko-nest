"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, RotateCcw, Volume2 } from "lucide-react";
import { playKiswahiliVoice, playTactileTone, SpeechHandle } from "@/lib/audio";
import { MarketArtSvg, MarketItemKind } from "./MarketArtSvg";

interface HerufiRound {
  letter: string;
  soundCueSw: string;
  target: MarketItemKind;
  targetWordSw: string;
  choices: { kind: MarketItemKind; labelSw: string }[];
}

const HERUFI_ROUNDS: HerufiRound[] = [
  {
    letter: "M",
    soundCueSw: "M kama Maembe",
    target: "embe",
    targetWordSw: "Maembe",
    choices: [
      { kind: "embe", labelSw: "Maembe" },
      { kind: "ndizi", labelSw: "Ndizi" },
      { kind: "chungwa", labelSw: "Chungwa" },
    ],
  },
  {
    letter: "N",
    soundCueSw: "N kama Ndizi",
    target: "ndizi",
    targetWordSw: "Ndizi",
    choices: [
      { kind: "parachichi", labelSw: "Parachichi" },
      { kind: "ndizi", labelSw: "Ndizi" },
      { kind: "embe", labelSw: "Maembe" },
    ],
  },
  {
    letter: "P",
    soundCueSw: "P kama Parachichi",
    target: "parachichi",
    targetWordSw: "Parachichi",
    choices: [
      { kind: "nyanya", labelSw: "Nyanya" },
      { kind: "chungwa", labelSw: "Chungwa" },
      { kind: "parachichi", labelSw: "Parachichi" },
    ],
  },
  {
    letter: "C",
    soundCueSw: "Ch kama Chungwa",
    target: "chungwa",
    targetWordSw: "Chungwa",
    choices: [
      { kind: "chungwa", labelSw: "Chungwa" },
      { kind: "parachichi", labelSw: "Parachichi" },
      { kind: "ndizi", labelSw: "Ndizi" },
    ],
  },
];

interface HerufiMatundaGameProps {
  childName: string;
  muted: boolean;
  locked: boolean;
  onRoundComplete?: (score: number, total: number) => void;
}

export function HerufiMatundaGame({
  childName,
  muted,
  locked,
  onRoundComplete,
}: HerufiMatundaGameProps) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<"idle" | "correct" | "try_again">("idle");
  const [finished, setFinished] = useState(false);
  const speechRef = useRef<SpeechHandle | null>(null);

  const current = HERUFI_ROUNDS[roundIdx];

  const speakPhonics = (text: string) => {
    if (muted) return;
    speechRef.current?.stop();
    speechRef.current = playKiswahiliVoice(text, { rate: 0.88 });
  };

  useEffect(() => {
    if (!locked && !finished && current) {
      speakPhonics(
        `Sikiliza sauti ya herufi ${current.letter}. Ni tunda gani linaanza na herufi ${current.letter}?`
      );
    }
    return () => {
      speechRef.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundIdx, finished, locked]);

  const handleSelect = (kind: MarketItemKind) => {
    if (locked || finished || feedback === "correct") return;

    if (kind === current.target) {
      playTactileTone("chime");
      setFeedback("correct");
      const nextScore = score + 1;
      setScore(nextScore);
      speakPhonics(`Vizuri sana ${childName}! ${current.soundCueSw}!`);

      setTimeout(() => {
        if (roundIdx + 1 >= HERUFI_ROUNDS.length) {
          setFinished(true);
          onRoundComplete?.(nextScore, HERUFI_ROUNDS.length);
        } else {
          setRoundIdx((i) => i + 1);
          setFeedback("idle");
        }
      }, 1150);
    } else {
      playTactileTone("tap");
      setFeedback("try_again");
      speakPhonics(`Jaribu tena ${childName}. Tafuta tunda la herufi ${current.letter}.`);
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
          <h3 className="text-xl font-bold text-[#0F5132]">Vizuri Sana, {childName}!</h3>
          <p className="mt-1 text-sm text-[#475569]">
            Completed Herufi za Matunda ({score}/{HERUFI_ROUNDS.length} Kiswahili phonics sounds).
          </p>
        </div>
        <button
          type="button"
          onClick={handleRestart}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#0F5132] px-6 text-sm font-semibold text-white hover:bg-[#0B3D26]"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Play Again</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Progress Dots + Large Letter Sound Tile */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {HERUFI_ROUNDS.map((_, i) => (
            <span
              key={i}
              className={`h-3 w-10 rounded-full transition-colors ${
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
            speakPhonics(
              `Sikiliza sauti ya herufi ${current.letter}. ${current.letter}... Ni tunda gani?`
            )
          }
          className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-[#0F5132] bg-[#F0F7F4] px-4 text-sm font-semibold text-[#0F5132] hover:bg-[#E2EFEA]"
        >
          <Volume2 className="h-5 w-5" />
          <span>Sikiliza Herufi ({current.letter})</span>
        </button>
      </div>

      {/* Central Letter Cue */}
      <div
        className={`flex flex-col items-center justify-center rounded-xl border-2 p-6 text-center transition-colors ${
          feedback === "correct"
            ? "border-[#0F5132] bg-[#ECFDF5]"
            : feedback === "try_again"
            ? "border-[#C25934] bg-[#FDF4F0]"
            : "border-[#E2E8F0] bg-[#FAF9F6]"
        }`}
      >
        <button
          type="button"
          onClick={() => speakPhonics(`Herufi ${current.letter}. ${current.soundCueSw}.`)}
          className="flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-[#0F5132] bg-white text-5xl font-bold text-[#0F5132] active:scale-95"
        >
          {current.letter}
        </button>
        <p className="mt-3 text-sm font-medium text-[#475569]">
          Gusa tunda linaloanza na sauti{" "}
          <strong className="text-[#1E293B]">&ldquo;{current.letter}&rdquo;</strong>
        </p>
      </div>

      {/* Pictorial Fruit Choice Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {current.choices.map((choice) => (
          <button
            key={choice.kind}
            type="button"
            disabled={locked}
            onClick={() => handleSelect(choice.kind)}
            className="flex min-h-[132px] flex-col items-center justify-center gap-2.5 rounded-xl border-2 border-[#E2E8F0] bg-white p-4 transition-colors hover:border-[#0F5132] hover:bg-[#F0F7F4] active:scale-[0.98]"
          >
            <MarketArtSvg kind={choice.kind} className="h-16 w-16" />
            <span className="text-sm font-semibold text-[#1E293B]">{choice.labelSw}</span>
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
            ? `Vizuri sana! ${current.soundCueSw}.`
            : `Jaribu tena — sikiliza sauti ${current.letter}!`}
        </p>
      )}
    </div>
  );
}
