"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpenCheck,
  ClipboardList,
  Clock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { ActivityCardsPanel } from "@/components/tablet/ActivityCardsPanel";
import { OtpCheckModal } from "@/components/tablet/OtpCheckModal";
import { RosterTable } from "@/components/tablet/RosterTable";
import { useSokoNest } from "@/lib/store/SokoNestContext";
import { ChildLevel, Session } from "@/lib/types";

export default function TabletPage() {
  const {
    state,
    checkInPaidBooking,
    checkOutWithOtp,
    checkOutWithOverride,
    toggleRoutineTick,
    logMilestone,
    approveLevelUp,
    syncNow,
  } = useSokoNest();

  const [activeTab, setActiveTab] = useState<"roster" | "activities" | "security">("roster");
  const [selectedActivityLevel, setSelectedActivityLevel] = useState<ChildLevel>("Sprout");
  const [pickupSessionId, setPickupSessionId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const nest = state.nests[0];
  const today = new Date().toISOString().slice(0, 10);

  const todaySessions = useMemo(
    () => state.sessions.filter((s) => s.date === today),
    [state.sessions, today]
  );

  const checkedInCount = todaySessions.filter(
    (s) => s.check_in_time && !s.check_out_time
  ).length;
  const bookedWaitingCount = todaySessions.filter((s) => !s.check_in_time).length;
  const verifiedTodayCount = todaySessions.filter((s) => s.verified).length;

  const allSecurityEntries = useMemo(() => {
    return state.sessions
      .flatMap((s) => {
        const child = state.children.find((c) => c.id === s.child_id);
        return s.security_log.map((entry) => ({
          ...entry,
          childName: child?.name ?? "Unknown",
          sessionId: s.id,
        }));
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [state.children, state.sessions]);

  const modalSession: Session | null = pickupSessionId
    ? state.sessions.find((s) => s.id === pickupSessionId) ?? null
    : null;
  const modalChild = modalSession
    ? state.children.find((c) => c.id === modalSession.child_id) ?? null
    : null;
  const modalParent = modalChild
    ? state.parents.find((p) => p.id === modalChild.parent_id) ?? null
    : null;

  const handleManualSync = async () => {
    setSyncing(true);
    await syncNow();
    setTimeout(() => setSyncing(false), 350);
  };

  return (
    <div className="space-y-5">
      {/* Compact, Tamper-Proof Caregiver Hub Bar */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white px-5 py-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#BBF7D0] bg-[#F0F7F4] px-2.5 py-1 text-xs font-semibold text-[#0F5132]">
              <Users className="h-3.5 w-3.5" />
              {nest.name}
            </span>
            <h1 className="text-lg font-semibold tracking-tight text-[#1E293B]">
              Caregiver Hub Tablet
            </h1>
            <span className="hidden md:inline text-xs text-[#64748B]">
              • 100% Screen-Free for Children
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] px-3 py-1.5 text-xs">
              <span className="text-[#64748B]">Present</span>
              <span className="font-mono-num font-bold text-[#1E293B]">
                {checkedInCount}/{nest.capacity}
              </span>
              {bookedWaitingCount > 0 && (
                <span className="font-mono-num font-semibold text-[#0F5132]">
                  (+{bookedWaitingCount} paid)
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] px-3 py-1.5 text-xs">
              <span className="text-[#64748B]">Verified</span>
              <span className="font-mono-num font-bold text-[#0F5132]">
                {verifiedTodayCount}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void handleManualSync()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#475569] hover:border-[#0F5132] hover:text-[#0F5132]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              <span>Sync</span>
            </button>
          </div>
        </div>

        {/* Large Touch Navigation Tabs (>=48px height) */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-3.5">
          <button
            type="button"
            onClick={() => setActiveTab("roster")}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${
              activeTab === "roster"
                ? "bg-[#0F5132] text-white"
                : "border border-[#E2E8F0] bg-[#FAF9F6] text-[#475569] hover:text-[#1E293B]"
            }`}
          >
            <ClipboardList className="h-4 w-4" />
            <span>Check-In / Out Gate</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("activities")}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${
              activeTab === "activities"
                ? "bg-[#0F5132] text-white"
                : "border border-[#E2E8F0] bg-[#FAF9F6] text-[#475569] hover:text-[#1E293B]"
            }`}
          >
            <BookOpenCheck className="h-4 w-4" />
            <span>Activity Cards &amp; Progress</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("security")}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${
              activeTab === "security"
                ? "bg-[#1E293B] text-white"
                : "border border-[#E2E8F0] bg-[#FAF9F6] text-[#475569] hover:text-[#1E293B]"
            }`}
          >
            <ShieldAlert className="h-4 w-4" />
            <span>Security Audit Log</span>
            {allSecurityEntries.length > 0 && (
              <span className="font-mono-num rounded bg-[#B91C1C] px-1.5 py-0.5 text-[11px] text-white">
                {allSecurityEntries.length}
              </span>
            )}
          </button>
        </div>
      </section>

      {/* Main Content Area */}
      {activeTab === "roster" && (
        <RosterTable
          childrenList={state.children}
          parents={state.parents}
          bookings={state.bookings}
          sessions={state.sessions}
          payments={state.payments}
          onOneTapCheckIn={checkInPaidBooking}
          onOpenPickupModal={(session) => setPickupSessionId(session.id)}
          onToggleRoutine={toggleRoutineTick}
        />
      )}

      {activeTab === "activities" && (
        <ActivityCardsPanel
          selectedLevel={selectedActivityLevel}
          onSelectLevel={setSelectedActivityLevel}
          childrenList={state.children}
          sessions={state.sessions}
          reports={state.reports}
          onLogMilestone={logMilestone}
          onApproveLevelUp={approveLevelUp}
        />
      )}

      {activeTab === "security" && (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#1E293B]">
                Gate Security &amp; Dead-Phone Override Audit Trail
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Every rejected Pickup OTP (which also sends an SMS alert to the mother) and
                Dead-Phone Fallback Override is immutably logged here.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F5132]">
              <ShieldCheck className="h-4 w-4" />
              Zero-Leakage Protocol
            </span>
          </div>

          {allSecurityEntries.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#FAF9F6] p-8 text-center text-sm text-[#64748B]">
              No security alerts or overrides logged yet. Test a Wrong OTP or Dead-Phone Fallback
              at Pickup Check-Out to generate an audit record.
            </div>
          ) : (
            <div className="space-y-2.5">
              {allSecurityEntries.map((entry) => {
                const isWrong = entry.reason === "WRONG_OTP";
                return (
                  <div
                    key={entry.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3.5 text-xs ${
                      isWrong
                        ? "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
                        : "border-[#FED7AA] bg-[#FDF4F0] text-[#9A3412]"
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 font-semibold">
                        <span>
                          {isWrong ? "WRONG OTP BLOCKED" : "DEAD-PHONE FALLBACK OVERRIDE"}
                        </span>
                        <span>•</span>
                        <span>Child: {entry.childName}</span>
                      </div>
                      <p>{entry.note}</p>
                    </div>
                    <div className="text-right font-mono-num">
                      <p className="font-semibold">Input: {entry.entered_otp}</p>
                      <p className="flex items-center justify-end gap-1 text-[11px] opacity-80">
                        <Clock className="h-3 w-3" />
                        {new Date(entry.timestamp).toLocaleTimeString("en-KE", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Secret Pickup OTP & Dead-Phone Fallback Modal (Check-Out Only) */}
      <OtpCheckModal
        open={Boolean(pickupSessionId)}
        session={modalSession}
        child={modalChild}
        parent={modalParent}
        demoFastForward4h={state.demo_fast_forward_4h}
        onClose={() => setPickupSessionId(null)}
        onSubmitOtp={checkOutWithOtp}
        onSubmitOverride={checkOutWithOverride}
      />
    </div>
  );
}
