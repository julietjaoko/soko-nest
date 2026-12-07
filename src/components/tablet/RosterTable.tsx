"use client";

import React, { useRef, useState } from "react";
import {
  BookOpenCheck,
  CheckCircle2,
  Clock,
  CupSoda,
  KeyRound,
  LogIn,
  LogOut,
  Moon,
  ShieldCheck,
  Volume2,
} from "lucide-react";
import { playKiswahiliVoice, playTactileTone, SpeechHandle } from "@/lib/audio";
import {
  Child,
  MasteryStatus,
  Parent,
  Payment,
  Report,
  RoutineTicks,
  Session,
  SkillArea,
} from "@/lib/types";
import { LearnedTodayBar } from "./LearnedTodayBar";

interface RosterTableProps {
  childrenList: Child[];
  parents: Parent[];
  sessions: Session[];
  payments: Payment[];
  reports: Report[];
  onOpenCheckModal: (mode: "check_in" | "check_out", session: Session) => void;
  onToggleRoutine: (sessionId: string, key: keyof RoutineTicks) => void;
  onLogMilestone: (
    childId: string,
    sessionId: string,
    skillArea: SkillArea,
    status: MasteryStatus
  ) => Report | null;
  onApproveLevelUp: (childId: string) => void;
  onOpenActivityForLevel: (level: Child["level"]) => void;
}

const ROUTINE_STEPS: {
  key: keyof RoutineTicks;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "arrival", label: "Arrival", icon: LogIn },
  { key: "porridge", label: "Porridge", icon: CupSoda },
  { key: "games", label: "Play", icon: BookOpenCheck },
  { key: "rest", label: "Rest", icon: Moon },
  { key: "pickup", label: "Pickup", icon: LogOut },
];

function levelBadgeStyle(level: Child["level"]): string {
  if (level === "Seed") return "border-[#E2E8F0] bg-[#FAF9F6] text-[#475569]";
  if (level === "Sprout") return "border-[#BBF7D0] bg-[#F0F7F4] text-[#0F5132]";
  return "border-[#FED7AA] bg-[#FDF4F0] text-[#C25934]";
}

function formatTime(iso: string | null): string {
  if (!iso) return "--:--";
  try {
    return new Date(iso).toLocaleTimeString("en-KE", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "--:--";
  }
}

export function RosterTable({
  childrenList,
  parents,
  sessions,
  payments,
  reports,
  onOpenCheckModal,
  onToggleRoutine,
  onLogMilestone,
  onApproveLevelUp,
  onOpenActivityForLevel,
}: RosterTableProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [playingRestChildId, setPlayingRestChildId] = useState<string | null>(null);
  const restAudioRef = useRef<SpeechHandle | null>(null);

  const handlePlaySautiYaMama = (child: Child, parent: Parent) => {
    if (playingRestChildId === child.id) {
      restAudioRef.current?.stop();
      setPlayingRestChildId(null);
      return;
    }
    restAudioRef.current?.stop();
    const soothingLine = `Lala salama ${child.name}, mtoto wangu mpendwa. Mama yuko sokoni karibu nawe, tutaonana jioni.`;
    restAudioRef.current = playKiswahiliVoice(soothingLine, {
      audioUrl: parent.sauti_ya_mama_url,
      rate: 0.85,
      onStart: () => setPlayingRestChildId(child.id),
      onEnd: () => setPlayingRestChildId(null),
    });
  };

  // Sort so newly booked / active check-ins appear first (Amina jumps to top right after Mercy books!)
  const sortedRows = [...childrenList].sort((a, b) => {
    const sa = sessions.find((s) => s.child_id === a.id && s.date === today);
    const sb = sessions.find((s) => s.child_id === b.id && s.date === today);
    const score = (s?: Session) => {
      if (!s) return 0;
      if (!s.check_in_time) return 4; // Newly booked awaiting check-in
      if (!s.check_out_time) return 3; // Currently checked in
      return 2; // Checked out / verified
    };
    return score(sb) - score(sa);
  });

  return (
    <div className="space-y-4">
      {sortedRows.map((child) => {
        const parent = parents.find((p) => p.id === child.parent_id);
        const session = sessions.find((s) => s.child_id === child.id && s.date === today);
        const payment = session
          ? payments.find((p) => p.booking_id === session.booking_id)
          : undefined;
        const latestReport = reports.find((r) => r.child_id === child.id);

        const isBookedOnly = Boolean(session && !session.check_in_time);
        const isCheckedIn = Boolean(session && session.check_in_time && !session.check_out_time);
        const isCompleted = Boolean(session && session.check_out_time);

        return (
          <article
            key={child.id}
            className={`rounded-xl border bg-white p-5 transition-colors ${
              isBookedOnly
                ? "border-[#0F5132]"
                : isCheckedIn
                ? "border-[#CBD5E1]"
                : "border-[#E2E8F0]"
            }`}
          >
            {/* Child Header Row */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] text-base font-bold text-[#0F5132]">
                  {child.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-[#1E293B]">{child.name}</h3>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${levelBadgeStyle(
                        child.level
                      )}`}
                    >
                      {child.level} • {child.age}y
                    </span>
                    {payment && (
                      <span className="font-mono-num rounded-md border border-[#BBF7D0] bg-[#F0F7F4] px-2 py-0.5 text-[11px] font-medium text-[#0F5132]">
                        KES {payment.amount_kes} Paid
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Guardian: {parent?.name ?? "Market Trader"} • {parent?.occupation ?? "Wakulima"}
                  </p>
                </div>
              </div>

              {/* Gate Status + Large Touch Action Button (>=48px) */}
              <div className="flex flex-wrap items-center gap-2.5">
                {session && (
                  <div className="hidden sm:flex items-center gap-3 rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] px-3 py-2 text-xs">
                    <span className="flex items-center gap-1 text-[#475569]">
                      <Clock className="h-3.5 w-3.5 text-[#64748B]" />
                      In:{" "}
                      <strong className="font-mono-num text-[#1E293B]">
                        {formatTime(session.check_in_time)}
                      </strong>
                    </span>
                    <span className="text-[#CBD5E1]">|</span>
                    <span className="text-[#475569]">
                      Out:{" "}
                      <strong className="font-mono-num text-[#1E293B]">
                        {formatTime(session.check_out_time)}
                      </strong>
                    </span>
                  </div>
                )}

                {isBookedOnly && session && (
                  <button
                    type="button"
                    onClick={() => onOpenCheckModal("check_in", session)}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#0F5132] px-5 text-sm font-semibold text-white hover:bg-[#0B3D26]"
                  >
                    <KeyRound className="h-4 w-4" />
                    <span>Enter OTP to Check In</span>
                  </button>
                )}

                {isCheckedIn && session && (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenActivityForLevel(child.level)}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 text-sm font-medium text-[#1E293B] hover:border-[#0F5132] hover:text-[#0F5132]"
                    >
                      <BookOpenCheck className="h-4 w-4" />
                      <span>{child.level} Activity Cards</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCheckModal("check_out", session)}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#C25934] px-5 text-sm font-semibold text-white hover:bg-[#A84928]"
                    >
                      <KeyRound className="h-4 w-4" />
                      <span>OTP Check-Out</span>
                    </button>
                  </>
                )}

                {isCompleted && session && (
                  <span
                    className={`inline-flex min-h-[48px] items-center gap-2 rounded-lg border px-4 text-xs font-semibold ${
                      session.verified
                        ? "border-[#BBF7D0] bg-[#ECFDF5] text-[#0F5132]"
                        : "border-[#FED7AA] bg-[#FDF4F0] text-[#C25934]"
                    }`}
                  >
                    {session.verified ? (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        <span>Verified Child-Day (+KES 40 Unlocked)</span>
                      </>
                    ) : (
                      <>
                        <Clock className="h-4 w-4" />
                        <span>Checked Out (&lt;4h — Unverified)</span>
                      </>
                    )}
                  </span>
                )}

                {!session && (
                  <span className="inline-flex min-h-[48px] items-center rounded-lg border border-dashed border-[#CBD5E1] bg-[#FAF9F6] px-4 text-xs font-medium text-[#64748B]">
                    Not booked today — book on /parent
                  </span>
                )}
              </div>
            </div>

            {/* Active Child Routine Tick-Offs + 1-Tap Learned Today */}
            {session && (isCheckedIn || isCompleted) && (
              <div className="mt-4 space-y-3 border-t border-[#E2E8F0] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-5">
                    {ROUTINE_STEPS.map(({ key, label, icon: Icon }) => {
                      const ticked = session.routine[key];
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            playTactileTone("tap");
                            onToggleRoutine(session.id, key);
                          }}
                          className={`min-h-[48px] flex items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                            ticked
                              ? "border-[#0F5132] bg-[#F0F7F4] text-[#0F5132]"
                              : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]"
                          }`}
                        >
                          {ticked ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                          ) : (
                            <Icon className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                          )}
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {parent && (
                    <button
                      type="button"
                      onClick={() => handlePlaySautiYaMama(child, parent)}
                      title="Play mother's Sauti ya Mama rest-time voice clip"
                      className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                        playingRestChildId === child.id
                          ? "border-[#C25934] bg-[#C25934] text-white"
                          : "border-[#E2E8F0] bg-[#FAF9F6] text-[#475569] hover:border-[#C25934] hover:text-[#C25934]"
                      }`}
                    >
                      <Volume2 className="h-4 w-4" />
                      <span>
                        {playingRestChildId === child.id ? "Playing Mama..." : "Sauti ya Mama"}
                      </span>
                    </button>
                  )}
                </div>

                <LearnedTodayBar
                  child={child}
                  sessionId={session.id}
                  latestReport={latestReport}
                  onLogMilestone={onLogMilestone}
                  onApproveLevelUp={onApproveLevelUp}
                />
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
