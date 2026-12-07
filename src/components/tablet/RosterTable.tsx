"use client";

import React from "react";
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
} from "lucide-react";
import { playTactileTone } from "@/lib/audio";
import {
  Booking,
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
  bookings: Booking[];
  sessions: Session[];
  payments: Payment[];
  reports: Report[];
  onOneTapCheckIn: (sessionId: string) => void;
  onOpenPickupModal: (session: Session) => void;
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
  { key: "play", label: "Play", icon: BookOpenCheck },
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
  bookings,
  sessions,
  payments,
  reports,
  onOneTapCheckIn,
  onOpenPickupModal,
  onToggleRoutine,
  onLogMilestone,
  onApproveLevelUp,
  onOpenActivityForLevel,
}: RosterTableProps) {
  const today = new Date().toISOString().slice(0, 10);

  const sortedRows = [...childrenList].sort((a, b) => {
    const sa = sessions.find((s) => s.child_id === a.id && s.date === today);
    const sb = sessions.find((s) => s.child_id === b.id && s.date === today);
    const score = (s?: Session) => {
      if (!s) return 0;
      if (!s.check_in_time) return 4; // Paid booking awaiting 1-tap drop-off check-in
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
        const booking = session
          ? bookings.find((b) => b.id === session.booking_id)
          : bookings.find((b) => b.child_id === child.id && b.date === today);
        const payment = session
          ? payments.find((p) => p.booking_id === session.booking_id)
          : undefined;
        const latestReport = reports.find((r) => r.child_id === child.id);

        const isPaid =
          booking?.payment_status === "paid" || payment?.status === "simulated_paid";
        const isPaidAwaitingDropOff = Boolean(session && isPaid && !session.check_in_time);
        const isCheckedIn = Boolean(session && session.check_in_time && !session.check_out_time);
        const isCompleted = Boolean(session && session.check_out_time);

        return (
          <article
            key={child.id}
            className={`rounded-xl border bg-white p-5 transition-colors ${
              isPaidAwaitingDropOff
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
                    {isPaid && (
                      <span className="font-mono-num rounded-md border border-[#BBF7D0] bg-[#F0F7F4] px-2 py-0.5 text-[11px] font-medium text-[#0F5132]">
                        KES {booking?.fee_kes ?? payment?.amount_kes ?? 100} Till (KES 0 fee)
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

                {/* Drop-off: 1-Tap Check In (NEVER asks for or exposes Pickup OTP) */}
                {isPaidAwaitingDropOff && session && (
                  <button
                    type="button"
                    onClick={() => {
                      playTactileTone("confirm");
                      onOneTapCheckIn(session.id);
                    }}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#0F5132] px-5 text-sm font-semibold text-white hover:bg-[#0B3D26]"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>1-Tap Check In</span>
                  </button>
                )}

                {/* Active Child: Open Activity Cards or Pickup OTP Check-Out */}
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
                      onClick={() => onOpenPickupModal(session)}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#C25934] px-5 text-sm font-semibold text-white hover:bg-[#A84928]"
                    >
                      <KeyRound className="h-4 w-4" />
                      <span>Pickup OTP Check-Out</span>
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
                    ) : session.early_medical_pickup ? (
                      <>
                        <Clock className="h-4 w-4" />
                        <span>Early Medical Pickup (No Subsidy)</span>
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
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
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
