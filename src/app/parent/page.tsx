"use client";

import React, { useMemo } from "react";
import { CheckCircle2, KeyRound, MapPin, Shield, User } from "lucide-react";
import { SmsInboxPreview } from "@/components/parent/SmsInboxPreview";
import { UssdPhoneFrame } from "@/components/parent/UssdPhoneFrame";
import { VoiceReportPlayer } from "@/components/parent/VoiceReportPlayer";
import { useSokoNest } from "@/lib/store/SokoNestContext";

export default function ParentPage() {
  const { state, bookSlotAndPay, logVoiceReportPlayed } = useSokoNest();

  const parent = useMemo(
    () => state.parents.find((p) => p.id === "parent-mercy") ?? state.parents[0],
    [state.parents]
  );

  const child = useMemo(
    () => state.children.find((c) => c.parent_id === parent.id) ?? state.children[0],
    [state.children, parent.id]
  );

  const today = new Date().toISOString().slice(0, 10);

  const activeBooking = useMemo(
    () => state.bookings.find((b) => b.child_id === child.id && b.date === today),
    [state.bookings, child.id, today]
  );

  const activeSession = useMemo(
    () => state.sessions.find((s) => s.child_id === child.id && s.date === today),
    [state.sessions, child.id, today]
  );

  const activePayment = useMemo(
    () =>
      activeBooking
        ? state.payments.find((p) => p.booking_id === activeBooking.id)
        : undefined,
    [state.payments, activeBooking]
  );

  const latestReport = useMemo(
    () => state.reports.find((r) => r.child_id === child.id),
    [state.reports, child.id]
  );

  const parentSmsMessages = useMemo(
    () => state.sms_inbox.filter((m) => m.parent_id === parent.id),
    [state.sms_inbox, parent.id]
  );

  const sessionStatusLabel = activeSession?.verified
    ? "Verified Child-Day"
    : activeSession?.check_out_time
    ? "Picked Up"
    : activeSession?.check_in_time
    ? "Checked In at Nest"
    : activeBooking?.payment_status === "paid"
    ? "Paid — Ready for Drop-Off"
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
              Parent Feature-Phone Simulator — USSD, SMS &amp; Voice Callback
            </h1>
            <p className="text-sm text-[#475569]">
              Child: <span className="font-semibold text-[#1E293B]">{child.name}</span> (
              {child.level}, {child.age} yrs) • Zero smartphone or data required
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
              <p className="text-[11px] font-medium text-[#64748B]">Secret Pickup OTP</p>
              <p className="font-mono-num mt-0.5 flex items-center gap-1.5 text-sm font-bold tracking-widest text-[#1E293B]">
                <KeyRound className="h-3.5 w-3.5 text-[#C25934]" />
                {activeBooking ? activeBooking.pickup_otp : "----"}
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

      {/* Focused 2-Column Workspace: USSD Feature-Phone Left + SMS Inbox & Voice Callback Right */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 xl:col-span-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
          <div className="mb-4 border-b border-[#E2E8F0] pb-3">
            <h2 className="text-sm font-semibold text-[#1E293B]">
              Feature-Phone USSD Simulator
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Book via M-Pesa STK Push and dial option 3 for Kiswahili voice reports.
            </p>
          </div>

          <UssdPhoneFrame
            parent={parent}
            child={child}
            activeBooking={activeBooking}
            activeSession={activeSession}
            activePayment={activePayment}
            latestReport={latestReport}
            onBookAndPay={() => bookSlotAndPay(parent.id, child.id)}
            onVoiceCallbackTriggered={(reportId) => logVoiceReportPlayed(parent.id, reportId)}
          />
        </div>

        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          <SmsInboxPreview messages={parentSmsMessages} phone={parent.phone} />

          <VoiceReportPlayer
            child={child}
            latestReport={latestReport}
            onPlayed={(reportId) => logVoiceReportPlayed(parent.id, reportId)}
          />
        </div>
      </div>
    </div>
  );
}
