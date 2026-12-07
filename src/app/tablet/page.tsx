"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpenCheck,
  ClipboardList,
  Clock,
  FastForward,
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
    checkInWithOtp,
    checkOutWithOtp,
    checkOutWithOverride,
    toggleRoutineTick,
    logMilestone,
    approveLevelUp,
    setDemoFastForward4h,
  } = useSokoNest();

  const [activeTab, setActiveTab] = useState<"roster" | "activities" | "security">("roster");
  const [selectedActivityLevel, setSelectedActivityLevel] = useState<ChildLevel>("Sprout");
  const [modalState, setModalState] = useState<{
    open: boolean;
    mode: "check_in" | "check_out";
    sessionId: string | null;
  }>({ open: false, mode: "check_in", sessionId: null });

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

  const modalSession: Session | null = modalState.sessionId
    ? state.sessions.find((s) => s.id === modalState.sessionId) ?? null
    : null;
  const modalChild = modalSession
    ? state.children.find((c) => c.id === modalSession.child_id) ?? null
    : null;
  const modalParent = modalChild
    ? state.parents.find((p) => p.id === modalChild.parent_id) ?? null
    : null;

  const handleOpenCheckModal = (mode: "check_in" | "check_out", session: Session) => {
    setModalState({ open: true, mode, sessionId: session.id });
  };

  const handleOpenActivityForLevel = (level: ChildLevel) => {
    setSelectedActivityLevel(level);
    setActiveTab("activities");
  };

  return (
    <div className="space-y-6">
      {/* Landscape Caregiver Hub Top Header */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#BBF7D0] bg-[#F0F7F4] px-2.5 py-0.5 font-semibold text-[#0F5132]">
                <Users className="h-3.5 w-3.5" />
                {nest.name}
              </span>
              <span>{nest.location}</span>
              <span>•</span>
              <span>100% Screen-Free for Children</span>
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-[#1E293B]">
              Caregiver Hub Tablet — Gate Security, Roster &amp; Activity Cards
            </h1>
          </div>

          {/* Live Capacity + Persistent Demo +4h Anti-Collusion Toggle */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] px-3.5 py-2">
              <p className="text-[11px] font-medium text-[#64748B]">Present / Capacity</p>
              <p className="font-mono-num text-sm font-bold text-[#1E293B]">
                {checkedInCount} / {nest.capacity}{" "}
                {bookedWaitingCount > 0 && (
                  <span className="text-xs font-medium text-[#0F5132]">
                    (+{bookedWaitingCount} booked)
                  </span>
                )}
              </p>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] px-3.5 py-2">
              <p className="text-[11px] font-medium text-[#64748B]">Verified Today</p>
              <p className="font-mono-num text-sm font-bold text-[#0F5132]">
                {verifiedTodayCount} child-day{verifiedTodayCount === 1 ? "" : "s"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setDemoFastForward4h(!state.demo_fast_forward_4h)}
              className={`min-h-[48px] flex items-center gap-2 rounded-lg border px-3.5 text-left transition-colors ${
                state.demo_fast_forward_4h
                  ? "border-[#0F5132] bg-[#F0F7F4] text-[#0F5132]"
                  : "border-[#E2E8F0] bg-[#FAF9F6] text-[#475569]"
              }`}
              title="Toggle fast-forward 4-hour anti-collusion check for live evaluation demos"
            >
              <FastForward className="h-4 w-4 shrink-0" />
              <div className="leading-tight">
                <p className="text-[11px] font-semibold">
                  Demo +4h Clock: {state.demo_fast_forward_4h ? "ON" : "OFF"}
                </p>
                <p className="text-[10px] opacity-80">
                  {state.demo_fast_forward_4h
                    ? "Check-out verifies >=4h rule live"
                    : "Enforces real 4h clock"}
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Large Touch Navigation Tabs (>=48px height) */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-4">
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
            <span>Daily Roster &amp; Check-In</span>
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
            <span>Activity Cards (Caregiver Coach)</span>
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
            <span>Security &amp; Override Audit Log</span>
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
          sessions={state.sessions}
          payments={state.payments}
          reports={state.reports}
          onOpenCheckModal={handleOpenCheckModal}
          onToggleRoutine={toggleRoutineTick}
          onLogMilestone={logMilestone}
          onApproveLevelUp={approveLevelUp}
          onOpenActivityForLevel={handleOpenActivityForLevel}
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
                Every rejected OTP and Dead-Phone Fallback Override is immutably logged with
                timestamp for county and sponsor compliance.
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
              in the Check-Out modal to generate an audit record.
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

      {/* Touch-Friendly OTP Check-In/Out & Dead-Phone Fallback Modal */}
      <OtpCheckModal
        open={modalState.open}
        mode={modalState.mode}
        session={modalSession}
        child={modalChild}
        parent={modalParent}
        demoFastForward4h={state.demo_fast_forward_4h}
        onClose={() => setModalState((s) => ({ ...s, open: false }))}
        onSubmitOtp={(sessionId, enteredOtp) =>
          modalState.mode === "check_in"
            ? checkInWithOtp(sessionId, enteredOtp)
            : checkOutWithOtp(sessionId, enteredOtp)
        }
        onSubmitOverride={(sessionId, idLast4, secretWord, reason) =>
          checkOutWithOverride(sessionId, idLast4, secretWord, reason)
        }
      />
    </div>
  );
}
