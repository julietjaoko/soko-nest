"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  CupSoda,
  KeyRound,
  Lock,
  LogIn,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { playTactileTone } from "@/lib/audio";
import { CheckActionResult } from "@/lib/store/SokoNestContext";
import {
  Booking,
  Child,
  Parent,
  Payment,
  RoutineTicks,
  Session,
} from "@/lib/types";

interface RosterTableProps {
  childrenList: Child[];
  parents: Parent[];
  bookings: Booking[];
  sessions: Session[];
  payments: Payment[];
  onOneTapCheckIn: (sessionId: string) => CheckActionResult;
  onOpenPickupModal: (session: Session) => void;
  onToggleRoutine: (sessionId: string, key: keyof RoutineTicks) => void;
}

type FilterKind = "all" | "waiting" | "checked_in" | "completed";

const CARE_TICKS: {
  key: "porridge" | "play" | "rest";
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "porridge", label: "Porridge", icon: CupSoda },
  { key: "play", label: "Play", icon: Sparkles },
  { key: "rest", label: "Rest", icon: Moon },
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
  onOneTapCheckIn,
  onOpenPickupModal,
  onToggleRoutine,
}: RosterTableProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [filter, setFilter] = useState<FilterKind>("all");
  const [query, setQuery] = useState("");
  const [checkInToast, setCheckInToast] = useState<string | null>(null);

  const enriched = useMemo(() => {
    return childrenList
      .map((child) => {
        const parent = parents.find((p) => p.id === child.parent_id);
        const session = sessions.find((s) => s.child_id === child.id && s.date === today);
        const booking = session
          ? bookings.find((b) => b.id === session.booking_id)
          : bookings.find((b) => b.child_id === child.id && b.date === today);
        const payment = session
          ? payments.find((p) => p.booking_id === session.booking_id)
          : undefined;
        const isPaid =
          booking?.payment_status === "paid" || payment?.status === "simulated_paid";
        const isWaiting = Boolean(session && isPaid && !session.check_in_time);
        const isCheckedIn = Boolean(session && session.check_in_time && !session.check_out_time);
        const isCompleted = Boolean(session && session.check_out_time);

        const sortScore = isWaiting ? 4 : isCheckedIn ? 3 : isCompleted ? 2 : 1;
        return {
          child,
          parent,
          session,
          booking,
          payment,
          isPaid,
          isWaiting,
          isCheckedIn,
          isCompleted,
          sortScore,
        };
      })
      .sort((a, b) => b.sortScore - a.sortScore);
  }, [bookings, childrenList, parents, payments, sessions, today]);

  const counts = useMemo(
    () => ({
      all: enriched.length,
      waiting: enriched.filter((r) => r.isWaiting).length,
      checked_in: enriched.filter((r) => r.isCheckedIn).length,
      completed: enriched.filter((r) => r.isCompleted).length,
    }),
    [enriched]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter((row) => {
      if (filter === "waiting" && !row.isWaiting) return false;
      if (filter === "checked_in" && !row.isCheckedIn) return false;
      if (filter === "completed" && !row.isCompleted) return false;
      if (q) {
        const hay = `${row.child.name} ${row.parent?.name ?? ""} ${row.child.level}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enriched, filter, query]);

  const handleCheckIn = (sessionId: string, childName: string) => {
    const res = onOneTapCheckIn(sessionId);
    if (res.ok) {
      playTactileTone("confirm");
      const nowStr = new Date().toLocaleTimeString("en-KE", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setCheckInToast(
        `${childName} checked in at ${nowStr} — Check-In Confirmation SMS sent to mother.`
      );
      setTimeout(() => setCheckInToast(null), 5000);
    }
  };

  return (
    <div className="space-y-4">
      {/* Live Check-In Confirmation SMS Feedback Toast */}
      {checkInToast && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#0F5132] bg-[#ECFDF5] px-4 py-3 text-sm font-semibold text-[#0F5132]"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>{checkInToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setCheckInToast(null)}
            className="text-xs font-medium underline hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Pills + Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "all", label: "All", count: counts.all },
              { key: "waiting", label: "Paid • Waiting Drop-Off", count: counts.waiting },
              { key: "checked_in", label: "Checked In", count: counts.checked_in },
              { key: "completed", label: "Picked Up", count: counts.completed },
            ] as const
          ).map((pill) => {
            const active = filter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setFilter(pill.key)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#1E293B] text-white"
                    : "border border-[#E2E8F0] bg-[#FAF9F6] text-[#475569] hover:text-[#1E293B]"
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`font-mono-num rounded px-1.5 py-0.5 text-[11px] ${
                    active
                      ? "bg-white/15 text-white"
                      : pill.key === "waiting" && pill.count > 0
                      ? "bg-[#0F5132] text-white"
                      : "bg-white text-[#64748B]"
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search child alias..."
            className="min-h-[40px] w-full rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] pl-9 pr-3 text-xs text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#0F5132] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Filtered Roster Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center text-sm text-[#64748B]">
          No children match this filter. New bookings from{" "}
          <span className="font-mono-num font-semibold text-[#1E293B]">*384*35481#</span> appear
          here automatically.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((row) => {
            const {
              child,
              parent,
              session,
              booking,
              payment,
              isPaid,
              isWaiting,
              isCheckedIn,
              isCompleted,
            } = row;

            // Compact single-line row for unbooked children so active gate rows dominate
            if (!session) {
              return (
                <div
                  key={child.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white/75 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E2E8F0] bg-[#FAF9F6] text-xs font-bold text-[#64748B]">
                      {child.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#1E293B]">{child.name}</span>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${levelBadgeStyle(
                          child.level
                        )}`}
                      >
                        {child.level} • {child.age}y
                      </span>
                      <span className="text-xs text-[#64748B]">• {parent?.name}</span>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-[#94A3B8]">
                    Awaiting USSD booking (<span className="font-mono-num">*384*35481#</span>)
                  </span>
                </div>
              );
            }

            return (
              <article
                key={child.id}
                className={`rounded-xl border bg-white p-5 transition-colors ${
                  isWaiting
                    ? "border-[#0F5132] border-l-4"
                    : isCheckedIn
                    ? "border-[#CBD5E1]"
                    : "border-[#E2E8F0]"
                }`}
              >
                {/* Child Header & Gate Check-In / Pickup OTP Row */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-lg border text-base font-bold ${
                        isWaiting
                          ? "border-[#BBF7D0] bg-[#F0F7F4] text-[#0F5132]"
                          : "border-[#E2E8F0] bg-[#FAF9F6] text-[#1E293B]"
                      }`}
                    >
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
                            KES {booking?.fee_kes ?? payment?.amount_kes ?? 120} Till (KES 0 fee)
                          </span>
                        )}
                        {isWaiting && (
                          <span className="rounded-md bg-[#0F5132] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                            New USSD Booking
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        Guardian: {parent?.name ?? "Market Trader"} •{" "}
                        {parent?.occupation ?? "Wakulima Market"}
                      </p>
                    </div>
                  </div>

                  {/* Gate Timestamps + Large Touch Action Button (>=48px) */}
                  <div className="flex flex-wrap items-center gap-2.5">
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

                    {isWaiting && (
                      <button
                        type="button"
                        onClick={() => handleCheckIn(session.id, child.name)}
                        className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#0F5132] px-5 text-sm font-semibold text-white hover:bg-[#0B3D26]"
                      >
                        <LogIn className="h-4 w-4" />
                        <span>1-Tap Check In</span>
                      </button>
                    )}

                    {isCheckedIn && (
                      <button
                        type="button"
                        onClick={() => onOpenPickupModal(session)}
                        className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#C25934] px-5 text-sm font-semibold text-white hover:bg-[#A84928]"
                      >
                        <KeyRound className="h-4 w-4" />
                        <span>Pickup OTP Check-Out</span>
                      </button>
                    )}

                    {isCompleted && (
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
                  </div>
                </div>

                {/* Locked Gate States + Interactive Care Ticks (Porridge, Play, Rest) */}
                {(isCheckedIn || isCompleted) && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E2E8F0] pt-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Read-only gate badges — cannot be spoofed by manual tap */}
                      <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#F0F7F4] px-3 text-xs font-semibold text-[#0F5132]">
                        <Lock className="h-3 w-3 opacity-70" />
                        <span>Checked In {formatTime(session.check_in_time)}</span>
                      </span>

                      <span
                        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
                          isCompleted
                            ? "border-[#BBF7D0] bg-[#F0F7F4] text-[#0F5132]"
                            : "border-[#E2E8F0] bg-[#FAF9F6] text-[#64748B]"
                        }`}
                      >
                        <Lock className="h-3 w-3 opacity-70" />
                        <span>
                          {isCompleted
                            ? `OTP Released ${formatTime(session.check_out_time)}`
                            : "Awaiting Secret OTP"}
                        </span>
                      </span>
                    </div>

                    {/* Interactive Care Routine Checks (Porridge, Play, Rest only) */}
                    <div className="flex flex-wrap items-center gap-2">
                      {CARE_TICKS.map(({ key, label, icon: Icon }) => {
                        const ticked = session.routine[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              playTactileTone("tap");
                              onToggleRoutine(session.id, key);
                            }}
                            className={`min-h-[48px] inline-flex items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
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
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
