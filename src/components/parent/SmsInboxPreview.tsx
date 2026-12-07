"use client";

import React from "react";
import { CheckCircle2, KeyRound, Mail, ShieldAlert } from "lucide-react";
import { SmsMessage } from "@/lib/types";

interface SmsInboxPreviewProps {
  messages: SmsMessage[];
  phone: string;
}

function formatShortTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("en-KE", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function SmsInboxPreview({ messages, phone }: SmsInboxPreviewProps) {
  const alertCount = messages.filter((m) => m.kind === "SECURITY_ALERT").length;

  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-4">
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-[#0F5132]" />
          <div>
            <h2 className="text-sm font-semibold text-[#1E293B]">
              Feature-Phone SMS Inbox Preview
            </h2>
            <p className="text-[11px] text-[#64748B]">
              Secret Pickup OTPs, Caregiver Check-In confirmations &amp; Wrong-OTP security alerts (
              {phone})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {alertCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#B91C1C]">
              <ShieldAlert className="h-3.5 w-3.5" />
              {alertCount} Security Alert{alertCount > 1 ? "s" : ""}
            </span>
          )}
          <span className="font-mono-num text-[11px] text-[#64748B]">
            {messages.length} SMS
          </span>
        </div>
      </div>

      <div className="max-h-[460px] divide-y divide-[#E2E8F0] overflow-y-auto bg-[#FAF9F6]">
        {messages.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#64748B]">
            No SMS messages yet. Dial *384*35481# to book via Lipa na M-Pesa Buy Goods (Till — KES 0
            fee) and receive your secret Pickup OTP.
          </div>
        ) : (
          messages.map((msg) => {
            const isAlert = msg.kind === "SECURITY_ALERT";
            const isOtp = msg.kind === "OTP";
            const isProgress = msg.kind === "PROGRESS_SMS";

            return (
              <div
                key={msg.id}
                className={`px-5 py-4 transition-colors ${
                  isAlert
                    ? "bg-[#FEF2F2] border-l-4 border-l-[#B91C1C]"
                    : isOtp
                    ? "bg-white border-l-4 border-l-[#0F5132]"
                    : isProgress
                    ? "bg-[#F0F7F4]/60 border-l-4 border-l-[#C25934]"
                    : "bg-white/80"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-1.5 font-semibold uppercase tracking-wide ${
                      isAlert
                        ? "text-[#B91C1C]"
                        : isOtp
                        ? "text-[#0F5132]"
                        : isProgress
                        ? "text-[#C25934]"
                        : "text-[#475569]"
                    }`}
                  >
                    {isAlert && <ShieldAlert className="h-3.5 w-3.5" />}
                    {isOtp && <KeyRound className="h-3.5 w-3.5" />}
                    {isProgress && <CheckCircle2 className="h-3.5 w-3.5" />}
                    <span>
                      {isProgress ? `${msg.sender_label} • KISWAHILI PROGRESS` : msg.sender_label}
                    </span>
                  </span>
                  <span className="font-mono-num text-[#64748B]">
                    {formatShortTime(msg.timestamp)}
                  </span>
                </div>

                <p
                  className={`mt-1.5 text-sm leading-relaxed ${
                    isAlert
                      ? "font-medium text-[#991B1B]"
                      : isProgress
                      ? "font-semibold text-[#1E293B]"
                      : "text-[#1E293B]"
                  }`}
                >
                  {msg.text}
                </p>

                {msg.otp_highlight && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0F7F4] px-3 py-1.5 text-xs text-[#0F5132]">
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>Secret Pickup OTP:</span>
                      <strong className="font-mono-num text-base tracking-[0.2em]">
                        {msg.otp_highlight}
                      </strong>
                    </span>
                    {msg.mpesa_ref && (
                      <span className="font-mono-num text-[11px] text-[#64748B]">
                        Till Ref: {msg.mpesa_ref} (KES 0 fee)
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="border-t border-[#E2E8F0] bg-white px-5 py-2.5 text-[11px] text-[#64748B] rounded-b-xl">
        Phase 1 low-cost SMS architecture keeps per-hub messaging under{" "}
        <span className="font-mono-num font-semibold text-[#1E293B]">KES 500/hub/month</span>.
      </div>
    </section>
  );
}
