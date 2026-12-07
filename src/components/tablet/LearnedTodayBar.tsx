"use client";

import React, { useState } from "react";
import { Award, Check, Sparkles } from "lucide-react";
import { playTactileTone } from "@/lib/audio";
import { Child, MasteryStatus, Report, SkillArea } from "@/lib/types";

interface LearnedTodayBarProps {
  child: Child;
  sessionId: string;
  latestReport: Report | undefined;
  onLogMilestone: (
    childId: string,
    sessionId: string,
    skillArea: SkillArea,
    status: MasteryStatus
  ) => Report | null;
  onApproveLevelUp: (childId: string) => void;
}

const SKILL_AREAS: SkillArea[] = ["Counting", "Letter Sounds", "Oral Language"];
const STATUSES: MasteryStatus[] = ["Emerging", "Developing", "Mastered"];

export function LearnedTodayBar({
  child,
  sessionId,
  latestReport,
  onLogMilestone,
  onApproveLevelUp,
}: LearnedTodayBarProps) {
  const [skillArea, setSkillArea] = useState<SkillArea>("Counting");
  const [justSaved, setJustSaved] = useState<MasteryStatus | null>(null);

  const handleTap = (status: MasteryStatus) => {
    const rep = onLogMilestone(child.id, sessionId, skillArea, status);
    if (rep) {
      playTactileTone("confirm");
      setJustSaved(status);
      setTimeout(() => setJustSaved(null), 3500);
    }
  };

  const canPromote = child.consecutive_mastered_count >= 3 && child.level !== "Bloom";
  const nextLevel = child.level === "Seed" ? "Sprout" : "Bloom";

  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#0F5132]" />
          <span className="text-xs font-semibold text-[#1E293B]">
            1-Tap &ldquo;Learned Today&rdquo; (Mastered sends Kiswahili Progress SMS)
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {SKILL_AREAS.map((area) => (
            <button
              key={area}
              type="button"
              onClick={() => setSkillArea(area)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                skillArea === area
                  ? "bg-[#1E293B] text-white"
                  : "border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#1E293B]"
              }`}
            >
              {area}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {STATUSES.map((status) => {
          const isCurrent = latestReport?.status === status;
          const isMastered = status === "Mastered";
          return (
            <button
              key={status}
              type="button"
              onClick={() => handleTap(status)}
              className={`min-h-[48px] flex items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                isMastered
                  ? isCurrent
                    ? "border-[#0F5132] bg-[#0F5132] text-white"
                    : "border-[#0F5132] bg-[#F0F7F4] text-[#0F5132] hover:bg-[#0F5132] hover:text-white"
                  : status === "Developing"
                  ? isCurrent
                    ? "border-[#C25934] bg-[#C25934] text-white"
                    : "border-[#FED7AA] bg-white text-[#C25934] hover:bg-[#FDF4F0]"
                  : isCurrent
                  ? "border-[#1E293B] bg-[#1E293B] text-white"
                  : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-slate-50"
              }`}
            >
              {justSaved === status && <Check className="h-3.5 w-3.5" />}
              <span>{status}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
        <span>
          Mastered Streak:{" "}
          <span className="font-mono-num font-semibold text-[#1E293B]">
            {child.consecutive_mastered_count}/3
          </span>
        </span>
        {justSaved ? (
          <span className="font-semibold text-[#0F5132]">
            Saved &ldquo;{justSaved}&rdquo;
            {justSaved === "Mastered"
              ? " — short Kiswahili SMS delivered to /parent Inbox."
              : " — available via USSD option 3."}
          </span>
        ) : latestReport ? (
          <span>
            Latest: <strong className="text-[#1E293B]">{latestReport.status}</strong> (
            {latestReport.skill_area})
          </span>
        ) : null}
      </div>

      {canPromote && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#BBF7D0] bg-[#ECFDF5] px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-xs text-[#0F5132]">
            <Award className="h-4 w-4 shrink-0" />
            <span>
              <strong>Level-Up Review:</strong> {child.name} reached 3 consecutive{" "}
              <em>Mastered</em> days. Promote to <strong>{nextLevel}</strong>?
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              playTactileTone("confirm");
              onApproveLevelUp(child.id);
            }}
            className="min-h-[40px] rounded-md bg-[#0F5132] px-3 text-xs font-semibold text-white hover:bg-[#0B3D26]"
          >
            Approve {nextLevel}
          </button>
        </div>
      )}
    </div>
  );
}
