"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  WifiOff,
} from "lucide-react";
import { playTactileTone } from "@/lib/audio";
import { Child, MasteryStatus, Report, Session, SkillArea } from "@/lib/types";
import { HerufiMatundaGame } from "./HerufiMatundaGame";
import { SokoCountGame } from "./SokoCountGame";

interface GameShellProps {
  childrenList: Child[];
  sessions: Session[];
  selectedChildId: string;
  onSelectChild: (childId: string) => void;
  onLogMilestone: (
    childId: string,
    sessionId: string,
    skillArea: SkillArea,
    status: MasteryStatus
  ) => Report | null;
}

export function GameShell({
  childrenList,
  sessions,
  selectedChildId,
  onSelectChild,
  onLogMilestone,
}: GameShellProps) {
  const [activeGame, setActiveGame] = useState<"soko_count" | "herufi">("soko_count");
  const [durationMinutes, setDurationMinutes] = useState<10 | 15>(10);
  const [secondsLeft, setSecondsLeft] = useState(10 * 60);
  const [running, setRunning] = useState(true);
  const [muted, setMuted] = useState(false);
  const [loggedFeedback, setLoggedFeedback] = useState<string | null>(null);

  const selectedChild =
    childrenList.find((c) => c.id === selectedChildId) ?? childrenList[0];

  const today = new Date().toISOString().slice(0, 10);
  const activeSession = sessions.find(
    (s) => s.child_id === selectedChild.id && s.date === today
  );

  useEffect(() => {
    if (!running || secondsLeft <= 0) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [running, secondsLeft]);

  const handleSetTimer = (mins: 10 | 15) => {
    setDurationMinutes(mins);
    setSecondsLeft(mins * 60);
    setRunning(true);
  };

  const formattedClock = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(
    secondsLeft % 60
  ).padStart(2, "0")}`;

  const isLocked = secondsLeft === 0;

  const handleQuickLogMastered = () => {
    const skill: SkillArea = activeGame === "soko_count" ? "Soko Count" : "Herufi za Matunda";
    const rep = onLogMilestone(
      selectedChild.id,
      activeSession?.id ?? `offline-${today}`,
      skill,
      "Mastered"
    );
    if (rep) {
      playTactileTone("confirm");
      setLoggedFeedback(
        `Logged "Mastered" in ${skill} for ${selectedChild.name}. Parent Kiswahili Voice Report updated!`
      );
      setTimeout(() => setLoggedFeedback(null), 4000);
    }
  };

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-5">
      {/* Top Bar: Game Switcher + Offline Badge + 10-15 Min Play Lock Timer */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveGame("soko_count")}
            className={`min-h-[48px] rounded-lg px-4 text-sm font-semibold transition-colors ${
              activeGame === "soko_count"
                ? "bg-[#0F5132] text-white"
                : "border border-[#E2E8F0] bg-[#FAF9F6] text-[#475569] hover:text-[#1E293B]"
            }`}
          >
            Soko Count (Numeracy)
          </button>
          <button
            type="button"
            onClick={() => setActiveGame("herufi")}
            className={`min-h-[48px] rounded-lg px-4 text-sm font-semibold transition-colors ${
              activeGame === "herufi"
                ? "bg-[#0F5132] text-white"
                : "border border-[#E2E8F0] bg-[#FAF9F6] text-[#475569] hover:text-[#1E293B]"
            }`}
          >
            Herufi za Matunda (Phonics)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#D1FAE5] bg-[#F0F7F4] px-2.5 py-1.5 text-xs font-medium text-[#0F5132]">
            <WifiOff className="h-3.5 w-3.5" />
            <span>Airplane Mode Ready</span>
          </span>

          {/* 10-15 Min Screen-Time Guardrail Timer */}
          <div className="flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] px-3 py-1.5">
            <Clock className="h-4 w-4 text-[#C25934]" />
            <span className="font-mono-num text-sm font-bold text-[#1E293B]">
              {formattedClock}
            </span>
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              aria-label={running ? "Pause game timer" : "Resume game timer"}
              className="ml-1 flex h-8 w-8 items-center justify-center rounded border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#1E293B]"
            >
              {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => handleSetTimer(durationMinutes === 10 ? 15 : 10)}
              className="rounded border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-medium text-[#475569] hover:text-[#1E293B]"
            >
              {durationMinutes}m
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "Unmute Kiswahili audio" : "Mute Kiswahili audio"}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#1E293B]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Player Selector + 1-Tap Mastered Log */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#64748B]">Playing Now:</span>
          {childrenList.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectChild(c.id)}
              className={`min-h-[40px] rounded-md px-3 text-xs font-semibold transition-colors ${
                c.id === selectedChild.id
                  ? "bg-[#1E293B] text-white"
                  : "border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#1E293B]"
              }`}
            >
              {c.name} ({c.level})
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleQuickLogMastered}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0F5132] px-4 text-xs font-semibold text-white hover:bg-[#0B3D26]"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Tap Mastered for {selectedChild.name}</span>
        </button>
      </div>

      {loggedFeedback && (
        <div className="rounded-lg border border-[#BBF7D0] bg-[#ECFDF5] px-4 py-2.5 text-xs font-semibold text-[#0F5132]">
          {loggedFeedback}
        </div>
      )}

      {/* Play Lock State (Screen-Time Guardrail) */}
      {isLocked ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#FED7AA] bg-[#FDF4F0] p-10 text-center space-y-3">
          <Lock className="h-10 w-10 text-[#C25934]" />
          <h3 className="text-lg font-semibold text-[#1E293B]">
            10-Minute Play Lock Reached — Time for Hands-On Play
          </h3>
          <p className="max-w-md text-sm text-[#475569]">
            Soko Nest caps digital play at 10–15 minutes per session so children return to wooden
            Montessori boards, porridge, and group play.
          </p>
          <button
            type="button"
            onClick={() => handleSetTimer(10)}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#0F5132] px-5 text-sm font-semibold text-white"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Caregiver Unlock (New 10m Session)</span>
          </button>
        </div>
      ) : activeGame === "soko_count" ? (
        <SokoCountGame
          childName={selectedChild.name}
          muted={muted}
          locked={isLocked}
        />
      ) : (
        <HerufiMatundaGame
          childName={selectedChild.name}
          muted={muted}
          locked={isLocked}
        />
      )}
    </div>
  );
}
