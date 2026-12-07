"use client";

import React, { useState } from "react";
import { BatteryMedium, Delete, Phone, PhoneOff, Signal } from "lucide-react";
import { playTactileTone } from "@/lib/audio";
import { Booking, Child, Parent, Payment, Session } from "@/lib/types";

type PhoneScreen = "IDLE" | "USSD_RESPONSE" | "STK_PROMPT";

interface UssdPhoneFrameProps {
  parent: Parent;
  child: Child;
  activeBooking: Booking | undefined;
  activeSession: Session | undefined;
  onBookAndPay: (plan: "daily" | "weekly") => {
    booking: Booking;
    session: Session;
    payment: Payment;
  };
  onSendReportSms: () => void;
}

const KEYPAD_ROWS = [
  [
    { key: "1", sub: "o_o" },
    { key: "2", sub: "ABC" },
    { key: "3", sub: "DEF" },
  ],
  [
    { key: "4", sub: "GHI" },
    { key: "5", sub: "JKL" },
    { key: "6", sub: "MNO" },
  ],
  [
    { key: "7", sub: "PQRS" },
    { key: "8", sub: "TUV" },
    { key: "9", sub: "WXYZ" },
  ],
  [
    { key: "*", sub: "+" },
    { key: "0", sub: "_" },
    { key: "#", sub: "USSD" },
  ],
];

export function UssdPhoneFrame({
  parent,
  child,
  activeBooking,
  activeSession,
  onBookAndPay,
  onSendReportSms,
}: UssdPhoneFrameProps) {
  const [screen, setScreen] = useState<PhoneScreen>("IDLE");
  const [dialBuffer, setDialBuffer] = useState("*384*254#");
  const [sessionId, setSessionId] = useState<string>("");
  const [ussdText, setUssdText] = useState<string>("");
  const [ussdMode, setUssdMode] = useState<"CON" | "END">("CON");
  const [ussdBodyLines, setUssdBodyLines] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastHttpStatus, setLastHttpStatus] = useState<string | null>(null);

  // Simulated Lipa na M-Pesa Buy Goods (Till) STK push state
  const [pendingPlan, setPendingPlan] = useState<"daily" | "weekly" | null>(null);
  const [stkPin, setStkPin] = useState("1234");
  const [postStkEndMessage, setPostStkEndMessage] = useState<string>("");

  const callUssdBackend = async (nextText: string, freshSession = false) => {
    const activeSid =
      freshSession || !sessionId ? `AT-${Date.now().toString(36)}` : sessionId;
    if (freshSession || !sessionId) {
      setSessionId(activeSid);
    }

    setLoading(true);
    try {
      const response = await fetch("/api/ussd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSid,
          phoneNumber: parent.phone,
          text: nextText,
        }),
      });

      const raw = await response.text();
      const action = response.headers.get("X-Soko-Action") ?? "NONE";
      setLastHttpStatus(`POST /api/ussd • ${response.status}`);

      const isEnd = raw.startsWith("END ");
      const stripped = raw.replace(/^(CON|END)\s+/, "");
      const lines = stripped.split("\n");

      setUssdText(nextText);
      setUssdMode(isEnd ? "END" : "CON");
      setUssdBodyLines(lines);

      if (action === "BOOK_DAILY" || action === "BOOK_WEEKLY") {
        const plan = action === "BOOK_WEEKLY" ? "weekly" : "daily";
        setPostStkEndMessage(stripped);
        if (activeSession && !activeSession.check_out_time) {
          setScreen("USSD_RESPONSE");
          setUssdBodyLines([
            `${child.name} already has an active paid booking today.`,
            `Secret Pickup OTP: ${activeBooking?.pickup_otp ?? activeSession.otp_code} (check SMS Inbox).`,
          ]);
        } else {
          setPendingPlan(plan);
          setStkPin("1234");
          setScreen("STK_PROMPT");
        }
        return;
      }

      if (action === "SEND_REPORT_SMS") {
        onSendReportSms();
        playTactileTone("confirm");
      }

      setScreen("USSD_RESPONSE");
    } catch {
      setLastHttpStatus("POST /api/ussd • offline");
      setUssdMode("END");
      setUssdBodyLines(["Network unreachable. Please retry *384*254#."]);
      setScreen("USSD_RESPONSE");
    } finally {
      setLoading(false);
    }
  };

  const handleDialUssd = () => {
    playTactileTone("confirm");
    void callUssdBackend("", true);
  };

  const handleConfirmStk = () => {
    if (stkPin.length < 4 || !pendingPlan) return;
    playTactileTone("confirm");
    onBookAndPay(pendingPlan);
    setUssdMode("END");
    setUssdBodyLines([postStkEndMessage]);
    setPendingPlan(null);
    setScreen("USSD_RESPONSE");
  };

  const handleMenuSelect = (choice: string) => {
    if (loading) return;
    playTactileTone("tap");
    const nextText = ussdText ? `${ussdText}*${choice}` : choice;
    void callUssdBackend(nextText, false);
  };

  const handleKeyPress = (key: string) => {
    playTactileTone("tap");

    if (screen === "IDLE") {
      setDialBuffer((prev) => (prev.length < 14 ? prev + key : prev));
      return;
    }

    if (screen === "STK_PROMPT") {
      if (/^\d$/.test(key)) {
        setStkPin((prev) => (prev.length < 4 ? prev + key : prev));
      }
      return;
    }

    if (screen === "USSD_RESPONSE" && ussdMode === "CON") {
      if (["1", "2", "3"].includes(key)) {
        handleMenuSelect(key);
      }
    }
  };

  const handleBackspace = () => {
    playTactileTone("tap");
    if (screen === "IDLE") {
      setDialBuffer((prev) => prev.slice(0, -1));
    } else if (screen === "STK_PROMPT") {
      setStkPin((prev) => prev.slice(0, -1));
    } else {
      setScreen("IDLE");
    }
  };

  const handleGreenCallKey = () => {
    if (screen === "IDLE") {
      handleDialUssd();
    } else if (screen === "STK_PROMPT") {
      handleConfirmStk();
    } else if (screen === "USSD_RESPONSE" && ussdMode === "END") {
      handleDialUssd();
    }
  };

  const handleRedEndKey = () => {
    playTactileTone("tap");
    setPendingPlan(null);
    setUssdText("");
    setScreen("IDLE");
    setDialBuffer("*384*254#");
  };

  const pendingAmount = pendingPlan === "weekly" ? 500 : 100;

  return (
    <div className="flex flex-col items-center">
      {/* Realistic Feature-Phone Chassis */}
      <div className="w-full max-w-[320px] rounded-[28px] border border-[#334155] bg-[#1E293B] p-4 shadow-sm">
        <div className="mb-3 flex flex-col items-center gap-1">
          <div className="h-1.5 w-14 rounded-full bg-[#334155]" />
          <span className="text-[10px] font-semibold tracking-[0.2em] text-[#94A3B8] uppercase">
            SokoKabambe 2G
          </span>
        </div>

        {/* High-Contrast LCD Screen */}
        <div className="overflow-hidden rounded-xl border-2 border-[#0F172A] bg-[#F4F7F4] text-[#1E293B]">
          <div className="flex items-center justify-between border-b border-[#CBD5E1] bg-[#E8EFEA] px-2.5 py-1 text-[10px] font-medium text-[#1E293B]">
            <span className="flex items-center gap-1">
              <Signal className="h-3 w-3 text-[#0F5132]" />
              Safaricom
            </span>
            <span className="font-mono-num">AT-USSD</span>
            <BatteryMedium className="h-3.5 w-3.5 text-[#0F5132]" />
          </div>

          <div className="min-h-[244px] p-3 flex flex-col justify-between text-xs">
            {screen === "IDLE" && (
              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-[#64748B]">
                    Africa&apos;s Talking USSD Webhook
                  </p>
                  <p className="mt-1 text-[11px] text-[#475569]">
                    Dial shortcode to hit live{" "}
                    <span className="font-mono-num font-semibold text-[#1E293B]">
                      POST /api/ussd
                    </span>
                    .
                  </p>
                </div>

                <div className="my-4 rounded-lg border border-[#CBD5E1] bg-white px-3 py-3 text-center">
                  <p className="font-mono-num text-xl font-semibold tracking-wider text-[#0F5132]">
                    {dialBuffer || "\u00A0"}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleDialUssd}
                  className="w-full rounded-md bg-[#0F5132] py-2 text-xs font-semibold text-white hover:bg-[#0B3D26] disabled:opacity-60"
                >
                  {loading ? "Connecting..." : "Dial *384*254#"}
                </button>
              </div>
            )}

            {screen === "USSD_RESPONSE" && (
              <div className="flex flex-1 flex-col justify-between space-y-2.5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num rounded bg-[#E8EFEA] px-1.5 py-0.5 text-[10px] font-bold text-[#0F5132]">
                      {ussdMode}
                    </span>
                    {lastHttpStatus && (
                      <span className="font-mono-num text-[9px] text-[#64748B]">
                        {lastHttpStatus}
                      </span>
                    )}
                  </div>

                  {ussdMode === "CON" ? (
                    <div className="space-y-1 pt-0.5">
                      <p className="font-semibold text-[#1E293B]">{ussdBodyLines[0]}</p>
                      {ussdBodyLines.slice(1).map((line) => {
                        const match = line.match(/^(\d)\.\s*(.+)$/);
                        if (!match) {
                          return (
                            <p key={line} className="text-[11px] text-[#475569]">
                              {line}
                            </p>
                          );
                        }
                        const [, num, label] = match;
                        return (
                          <button
                            key={line}
                            type="button"
                            disabled={loading}
                            onClick={() => handleMenuSelect(num)}
                            className="flex w-full items-center gap-2 rounded px-1.5 py-1.5 text-left text-[12px] hover:bg-[#E2EDE6] disabled:opacity-60"
                          >
                            <span className="font-mono-num font-bold text-[#0F5132]">{num}.</span>
                            <span className="font-medium text-[#1E293B]">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-[#CBD5E1] bg-white p-2.5 space-y-1.5">
                      {ussdBodyLines.map((line, i) => (
                        <p key={i} className="text-[11px] leading-relaxed text-[#1E293B]">
                          {line}
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                {ussdMode === "CON" ? (
                  <p className="text-[10px] text-[#64748B]">
                    Tap menu item or press keypad 1, 2, or 3.
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={handleDialUssd}
                    className="w-full rounded border border-[#CBD5E1] bg-white py-1.5 text-[11px] font-semibold text-[#0F5132] hover:bg-[#F0F7F4]"
                  >
                    Dial *384*254# Again
                  </button>
                )}
              </div>
            )}

            {screen === "STK_PROMPT" && (
              <div className="flex flex-1 flex-col justify-between">
                <div className="rounded-md border border-[#0F5132] bg-white p-2.5 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#0F5132]">
                    LIPA NA M-PESA BUY GOODS (TILL)
                  </p>
                  <p className="text-[11px] text-[#1E293B]">
                    Pay <span className="font-mono-num font-semibold">KES {pendingAmount}</span>{" "}
                    (KES 0 fee) to <strong>SOKO NEST TILL 842910</strong> for {child.name}.
                  </p>
                  <p className="text-[10px] text-[#64748B]">Enter M-Pesa PIN:</p>
                  <div className="font-mono-num rounded border border-[#CBD5E1] bg-[#FAF9F6] py-1 text-center text-sm tracking-[0.4em] text-[#1E293B]">
                    {"•".repeat(stkPin.length) || "____"}
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={handleDialUssd}
                    className="rounded border border-[#CBD5E1] bg-white py-1.5 text-[11px] font-medium text-[#475569]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmStk}
                    className="rounded bg-[#0F5132] py-1.5 text-[11px] font-semibold text-white hover:bg-[#0B3D26]"
                  >
                    Send PIN
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-[#CBD5E1] bg-[#E8EFEA] px-2.5 py-1 text-[10px] font-semibold text-[#475569]">
            <span>{screen === "IDLE" ? "Call" : "OK"}</span>
            <span>{screen === "IDLE" ? "Clear" : "Exit"}</span>
          </div>
        </div>

        {/* Call / Backspace / End Control Row */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleGreenCallKey}
            aria-label="Dial or Confirm"
            className="flex h-9 items-center justify-center rounded-lg bg-[#0F5132] text-white hover:bg-[#0B3D26]"
          >
            <Phone className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Backspace or Back"
            className="flex h-9 items-center justify-center rounded-lg border border-[#334155] bg-[#273449] text-[#E2E8F0] hover:bg-[#334155]"
          >
            <Delete className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleRedEndKey}
            aria-label="End Session"
            className="flex h-9 items-center justify-center rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B]"
          >
            <PhoneOff className="h-4 w-4" />
          </button>
        </div>

        {/* Physical T9 Keypad */}
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {KEYPAD_ROWS.flat().map((btn) => (
            <button
              key={btn.key}
              type="button"
              onClick={() => handleKeyPress(btn.key)}
              className="flex h-11 flex-col items-center justify-center rounded-lg border border-[#334155] bg-[#273449] text-white transition-colors hover:bg-[#334155] active:bg-[#0F5132]"
            >
              <span className="font-mono-num text-sm font-semibold leading-none">{btn.key}</span>
              <span className="mt-0.5 text-[9px] tracking-wider text-[#94A3B8]">{btn.sub}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Discreet Live-Endpoint Shortcuts Beneath Handset */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={handleDialUssd}
          className="rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#475569] hover:border-[#0F5132] hover:text-[#0F5132]"
        >
          Dial *384*254#
        </button>
        <button
          type="button"
          onClick={() => void callUssdBackend("3", true)}
          className="rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#C25934] hover:border-[#C25934]"
        >
          Request SMS Report (3)
        </button>
      </div>
    </div>
  );
}
