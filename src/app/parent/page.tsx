"use client";

import React, { useMemo, useRef, useState } from "react";
import { CheckCircle2, KeyRound, MapPin, Shield, User } from "lucide-react";
import { MpesaStkModal } from "@/components/parent/MpesaStkModal";
import { ParentChatView } from "@/components/parent/ParentChatView";
import { SautiYaMamaPanel } from "@/components/parent/SautiYaMamaPanel";
import { UssdPhoneFrame } from "@/components/parent/UssdPhoneFrame";
import { VoiceReportPlayer } from "@/components/parent/VoiceReportPlayer";
import { playKiswahiliVoice, playTactileTone, SpeechHandle } from "@/lib/audio";
import { useSokoNest } from "@/lib/store/SokoNestContext";
import { PARENT_DAILY_FEE_KES } from "@/lib/verification";

export default function ParentPage() {
  const {
    state,
    bookSlotAndPay,
    saveSautiYaMama,
    toggleParentConsent,
    submitCaregiverApplication,
    logVoiceReportPlayed,
  } = useSokoNest();

  const [stkModalOpen, setStkModalOpen] = useState(false);
  const quickVoiceRef = useRef<SpeechHandle | null>(null);

  const parent = useMemo(
    () => state.parents.find((p) => p.id === "parent-mercy") ?? state.parents[0],
    [state.parents]
  );

  const child = useMemo(
    () => state.children.find((c) => c.parent_id === parent.id) ?? state.children[0],
    [state.children, parent.id]
  );

  const today = new Date().toISOString().slice(0, 10);

  const activeSession = useMemo(
    () => state.sessions.find((s) => s.child_id === child.id && s.date === today),
    [state.sessions, child.id, today]
  );

  const activePayment = useMemo(
    () =>
      activeSession
        ? state.payments.find((p) => p.booking_id === activeSession.booking_id)
        : undefined,
    [state.payments, activeSession]
  );

  const latestReport = useMemo(
    () => state.reports.find((r) => r.child_id === child.id),
    [state.reports, child.id]
  );

  const parentMessages = useMemo(
    () => state.chat_messages.filter((m) => m.parent_id === parent.id),
    [state.chat_messages, parent.id]
  );

  const handlePlayLatestFromChat = () => {
    if (!latestReport) return;
    quickVoiceRef.current?.stop();
    playTactileTone("ring");
    logVoiceReportPlayed(parent.id, latestReport.id);
    setTimeout(() => {
      quickVoiceRef.current = playKiswahiliVoice(latestReport.swahili_transcript);
    }, 300);
  };

  const sessionStatusLabel = activeSession?.verified
    ? "Verified Child-Day"
    : activeSession?.check_out_time
    ? "Checked Out"
    : activeSession?.check_in_time
    ? "Checked In at Nest"
    : activeSession
    ? "Booked — Awaiting Drop-Off"
    : "Not Booked Today";

  return (
    <div className="space-y-6">
      {/* Grounded Trader Header Strip */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#FAF9F6] px-2.5 py-0.5 text-xs font-medium text-[#475569]">
                <User className="h-3.5 w-3.5 text-[#0F5132]" />
                {parent.name}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
                <MapPin className="h-3.5 w-3.5" />
                {parent.occupation}
              </span>
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-[#1E293B]">
              Parent Portal — Book, Pay &amp; Voice Reports
            </h1>
            <p className="text-sm text-[#475569]">
              Child:{" "}
              <span className="font-semibold text-[#1E293B]">{child.name}</span> ({child.level},{" "}
              {child.age} yrs) • Zero-PII alias active
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] px-3.5 py-2">
              <p className="text-[11px] font-medium text-[#64748B]">Today&apos;s Status</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-[#0F5132]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {sessionStatusLabel}
              </p>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] px-3.5 py-2">
              <p className="text-[11px] font-medium text-[#64748B]">Active Pickup OTP</p>
              <p className="font-mono-num mt-0.5 flex items-center gap-1.5 text-sm font-bold tracking-widest text-[#1E293B]">
                <KeyRound className="h-3.5 w-3.5 text-[#C25934]" />
                {activeSession ? activeSession.otp_code : "----"}
              </p>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] px-3.5 py-2">
              <p className="text-[11px] font-medium text-[#64748B]">Dead-Phone Fallback</p>
              <p className="font-mono-num mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                <Shield className="h-3.5 w-3.5 text-[#0F5132]" />
                ID ****{parent.national_id_last4} • {parent.secret_word}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace: Feature-Phone USSD Left + Chat/Voice/Trust Right */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 xl:col-span-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
          <div className="mb-4 border-b border-[#E2E8F0] pb-3">
            <h2 className="text-sm font-semibold text-[#1E293B]">
              Feature-Phone USSD Simulator
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Works on any KES 1,200 kabambe phone—no smartphone or internet required.
            </p>
          </div>

          <UssdPhoneFrame
            parent={parent}
            child={child}
            activeSession={activeSession}
            activePayment={activePayment}
            latestReport={latestReport}
            onBookAndPay={() => bookSlotAndPay(parent.id, child.id, "USSD")}
            onVoiceCallbackTriggered={(reportId) => logVoiceReportPlayed(parent.id, reportId)}
          />
        </div>

        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          <ParentChatView
            child={child}
            messages={parentMessages}
            activeSession={activeSession}
            onOpenBookingStk={() => setStkModalOpen(true)}
            onPlayLatestVoice={handlePlayLatestFromChat}
          />

          <VoiceReportPlayer
            child={child}
            latestReport={latestReport}
            onPlayed={(reportId) => logVoiceReportPlayed(parent.id, reportId)}
          />

          <SautiYaMamaPanel
            parent={parent}
            child={child}
            applications={state.caregiver_applications}
            onSaveVoice={(audioUrl, label, consent) =>
              saveSautiYaMama(parent.id, audioUrl, label, consent)
            }
            onToggleConsent={(granted) => toggleParentConsent(parent.id, granted)}
            onSubmitCaregiver={submitCaregiverApplication}
          />
        </div>
      </div>

      <MpesaStkModal
        open={stkModalOpen}
        childName={child.name}
        childLevel={child.level}
        amountKes={PARENT_DAILY_FEE_KES}
        parentPhone={parent.phone}
        onCancel={() => setStkModalOpen(false)}
        onConfirm={() => {
          bookSlotAndPay(parent.id, child.id, "SMS");
          setStkModalOpen(false);
        }}
      />
    </div>
  );
}
