"use client";

import React from "react";
import { CalendarCheck2, KeyRound, MessageSquare, Volume2 } from "lucide-react";
import { ChatMessage, Child, Session } from "@/lib/types";

interface ParentChatViewProps {
  child: Child;
  messages: ChatMessage[];
  activeSession: Session | undefined;
  onOpenBookingStk: () => void;
  onPlayLatestVoice: () => void;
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

export function ParentChatView({
  child,
  messages,
  activeSession,
  onOpenBookingStk,
  onPlayLatestVoice,
}: ParentChatViewProps) {
  const alreadyBooked = Boolean(activeSession && !activeSession.check_out_time);

  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[#0F5132]" />
          <h2 className="text-sm font-semibold text-[#1E293B]">
            Simple Parent Chat &amp; SMS Thread
          </h2>
        </div>
        <span className="font-mono-num text-[11px] text-[#64748B]">Shortcode *384*254#</span>
      </div>

      <div className="max-h-72 overflow-y-auto px-5 py-4 space-y-3 bg-[#FAF9F6]">
        {messages.map((msg) => {
          const isParent = msg.sender === "parent";
          return (
            <div
              key={msg.id}
              className={`flex ${isParent ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-xl border px-3.5 py-2.5 text-sm ${
                  isParent
                    ? "border-[#0F5132] bg-[#0F5132] text-white"
                    : "border-[#E2E8F0] bg-white text-[#1E293B]"
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-3 text-[10px]">
                  <span className={isParent ? "text-white/75" : "font-semibold text-[#64748B]"}>
                    {isParent ? "Mercy W." : `Soko Nest • ${msg.channel}`}
                  </span>
                  <span className={`font-mono-num ${isParent ? "text-white/70" : "text-[#94A3B8]"}`}>
                    {formatShortTime(msg.timestamp)}
                  </span>
                </div>
                <p className="leading-relaxed">{msg.text}</p>

                {msg.otp_highlight && (
                  <div className="mt-2 inline-flex items-center gap-2 rounded-md border border-[#BBF7D0] bg-[#F0F7F4] px-2.5 py-1 text-xs text-[#0F5132]">
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>Pickup OTP:</span>
                    <span className="font-mono-num text-sm font-bold tracking-widest">
                      {msg.otp_highlight}
                    </span>
                  </div>
                )}

                {msg.report_id && !isParent && (
                  <button
                    type="button"
                    onClick={onPlayLatestVoice}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#0F5132] hover:border-[#0F5132]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Listen in Kiswahili</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] bg-white px-5 py-3">
        <button
          type="button"
          onClick={onOpenBookingStk}
          disabled={alreadyBooked}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3D26] disabled:bg-[#E2E8F0] disabled:text-[#64748B]"
        >
          <CalendarCheck2 className="h-4 w-4" />
          <span>
            {alreadyBooked
              ? `${child.name} Booked (OTP ${activeSession?.otp_code})`
              : `Book Today for ${child.name} — KES 100`}
          </span>
        </button>

        <button
          type="button"
          onClick={onPlayLatestVoice}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#1E293B] hover:border-[#C25934] hover:text-[#C25934]"
        >
          <Volume2 className="h-3.5 w-3.5" />
          <span>Hear Voice Report</span>
        </button>
      </div>
    </section>
  );
}
