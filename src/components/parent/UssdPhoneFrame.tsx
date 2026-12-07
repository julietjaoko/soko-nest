"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BatteryMedium,
  Delete,
  Phone,
  PhoneCall,
  PhoneOff,
  Signal,
  Volume2,
} from "lucide-react";
import { playKiswahiliVoice, playTactileTone, SpeechHandle } from "@/lib/audio";
import { Child, Parent, Payment, Report, Session } from "@/lib/types";

type UssdScreen =
  | "IDLE"
  | "MAIN_MENU"
  | "BOOK_CONFIRM"
  | "STK_PROMPT"
  | "BOOKED_SUCCESS"
  | "OTP_VIEW"
  | "VOICE_CALLBACK"
  | "CONSENT_VIEW";

interface UssdPhoneFrameProps {
  parent: Parent;
  child: Child;
  activeSession: Session | undefined;
  activePayment: Payment | undefined;
  latestReport: Report | undefined;
  onBookAndPay: () => { session: Session; payment: Payment };
  onVoiceCallbackTriggered: (reportId: string) => void;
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
  activeSession,
  activePayment,
  latestReport,
  onBookAndPay,
  onVoiceCallbackTriggered,
}: UssdPhoneFrameProps) {
  const [screen, setScreen] = useState<UssdScreen>("IDLE");
  const [dialBuffer, setDialBuffer] = useState("*384*254#");
  const [ussdReply, setUssdReply] = useState("");
  const [stkPin, setStkPin] = useState("1234");
  const [recentOtp, setRecentOtp] = useState<string | null>(null);
  const [recentRef, setRecentRef] = useState<string | null>(null);
  const [isVoicePlaying, setIsVoicePlaying] = useState(false);
  const speechRef = useRef<SpeechHandle | null>(null);

  useEffect(() => {
    return () => {
      speechRef.current?.stop();
    };
  }, []);

  const stopVoice = () => {
    speechRef.current?.stop();
    speechRef.current = null;
    setIsVoicePlaying(false);
  };

  const triggerVoiceCallback = () => {
    stopVoice();
    setScreen("VOICE_CALLBACK");
    playTactileTone("ring");

    const script =
      latestReport?.swahili_transcript ??
      `Habari ${parent.name.split(" ")[0]}. Karibu Soko Nest Wakulima. Bado hakuna ripoti mpya ya leo kwa ${child.name}.`;

    if (latestReport) {
      onVoiceCallbackTriggered(latestReport.id);
    }

    setTimeout(() => {
      speechRef.current = playKiswahiliVoice(script, {
        onStart: () => setIsVoicePlaying(true),
        onEnd: () => setIsVoicePlaying(false),
      });
    }, 450);
  };

  const openMainMenu = () => {
    stopVoice();
    playTactileTone("confirm");
    setUssdReply("");
    setScreen("MAIN_MENU");
  };

  const handleConfirmStk = () => {
    if (stkPin.length < 4) return;
    playTactileTone("confirm");
    const result = onBookAndPay();
    setRecentOtp(result.session.otp_code);
    setRecentRef(result.payment.mpesa_ref);
    setUssdReply("");
    setScreen("BOOKED_SUCCESS");
  };

  const handleUssdChoice = (choice: string) => {
    if (screen === "MAIN_MENU") {
      if (choice === "1") {
        setUssdReply("");
        setScreen("BOOK_CONFIRM");
      } else if (choice === "2") {
        setUssdReply("");
        setScreen("OTP_VIEW");
      } else if (choice === "3") {
        setUssdReply("");
        triggerVoiceCallback();
      } else if (choice === "4") {
        setUssdReply("");
        setScreen("CONSENT_VIEW");
      } else if (choice === "0") {
        setUssdReply("");
        setScreen("IDLE");
      }
      return;
    }

    if (screen === "BOOK_CONFIRM") {
      if (choice === "1") {
        if (activeSession && !activeSession.check_out_time) {
          setScreen("OTP_VIEW");
        } else {
          setStkPin("1234");
          setScreen("STK_PROMPT");
        }
      } else if (choice === "0") {
        setScreen("MAIN_MENU");
      }
      setUssdReply("");
      return;
    }

    if (screen === "BOOKED_SUCCESS" || screen === "OTP_VIEW" || screen === "CONSENT_VIEW") {
      if (choice === "3") {
        triggerVoiceCallback();
      } else {
        setScreen("MAIN_MENU");
      }
      setUssdReply("");
    }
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

    if (screen === "VOICE_CALLBACK") {
      if (key === "1") triggerVoiceCallback();
      if (key === "0") {
        stopVoice();
        setScreen("MAIN_MENU");
      }
      return;
    }

    // Immediate menu selection for smooth demo ergonomics
    if (["0", "1", "2", "3", "4"].includes(key)) {
      setUssdReply(key);
      handleUssdChoice(key);
    }
  };

  const handleBackspace = () => {
    playTactileTone("tap");
    if (screen === "IDLE") {
      setDialBuffer((prev) => prev.slice(0, -1));
    } else if (screen === "STK_PROMPT") {
      setStkPin((prev) => prev.slice(0, -1));
    } else if (screen === "VOICE_CALLBACK") {
      stopVoice();
      setScreen("MAIN_MENU");
    } else {
      setScreen("MAIN_MENU");
    }
  };

  const handleGreenCallKey = () => {
    if (screen === "IDLE") {
      openMainMenu();
    } else if (screen === "STK_PROMPT") {
      handleConfirmStk();
    } else if (screen === "VOICE_CALLBACK") {
      triggerVoiceCallback();
    } else if (ussdReply) {
      handleUssdChoice(ussdReply);
    } else if (screen === "BOOK_CONFIRM") {
      handleUssdChoice("1");
    }
  };

  const handleRedEndKey = () => {
    playTactileTone("tap");
    stopVoice();
    setUssdReply("");
    setScreen("IDLE");
    setDialBuffer("*384*254#");
  };

  const displayOtp = activeSession?.otp_code ?? recentOtp;
  const displayRef = activePayment?.mpesa_ref ?? recentRef;

  return (
    <div className="flex flex-col items-center">
      {/* Realistic Feature-Phone Chassis */}
      <div className="w-full max-w-[320px] rounded-[28px] border border-[#334155] bg-[#1E293B] p-4 shadow-sm">
        {/* Speaker grille */}
        <div className="mb-3 flex flex-col items-center gap-1">
          <div className="h-1.5 w-14 rounded-full bg-[#334155]" />
          <span className="text-[10px] font-semibold tracking-[0.2em] text-[#94A3B8] uppercase">
            SokoKabambe 2G
          </span>
        </div>

        {/* High-Contrast LCD Screen */}
        <div className="overflow-hidden rounded-xl border-2 border-[#0F172A] bg-[#F4F7F4] text-[#1E293B]">
          {/* Carrier Status Bar */}
          <div className="flex items-center justify-between border-b border-[#CBD5E1] bg-[#E8EFEA] px-2.5 py-1 text-[10px] font-medium text-[#1E293B]">
            <span className="flex items-center gap-1">
              <Signal className="h-3 w-3 text-[#0F5132]" />
              Safaricom
            </span>
            <span className="font-mono-num">AT-USSD</span>
            <BatteryMedium className="h-3.5 w-3.5 text-[#0F5132]" />
          </div>

          {/* Active LCD Body */}
          <div className="min-h-[232px] p-3 flex flex-col justify-between text-xs">
            {screen === "IDLE" && (
              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-[#64748B]">
                    Africa&apos;s Talking USSD Sandbox
                  </p>
                  <p className="mt-1 text-[11px] text-[#475569]">
                    Dial Soko Nest shortcode or press green call key.
                  </p>
                </div>

                <div className="my-4 rounded-lg border border-[#CBD5E1] bg-white px-3 py-3 text-center">
                  <p className="font-mono-num text-xl font-semibold tracking-wider text-[#0F5132]">
                    {dialBuffer || "\u00A0"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openMainMenu}
                  className="w-full rounded-md bg-[#0F5132] py-2 text-xs font-semibold text-white hover:bg-[#0B3D26]"
                >
                  Dial *384*254#
                </button>
              </div>
            )}

            {screen === "MAIN_MENU" && (
              <div className="space-y-2">
                <p className="font-mono-num text-[11px] font-semibold text-[#0F5132]">
                  CON Soko Nest — Wakulima
                </p>
                <div className="space-y-1">
                  {[
                    { key: "1", label: "Book Today (KES 100)" },
                    { key: "2", label: "My Pickup OTP" },
                    { key: "3", label: "Today's Voice Report" },
                    { key: "4", label: "Sauti ya Mama / Consent" },
                    { key: "0", label: "Exit" },
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleKeyPress(item.key)}
                      className="flex w-full items-center gap-2 rounded px-1.5 py-1 text-left text-[12px] hover:bg-[#E2EDE6]"
                    >
                      <span className="font-mono-num font-bold text-[#0F5132]">{item.key}.</span>
                      <span className="font-medium text-[#1E293B]">{item.label}</span>
                    </button>
                  ))}
                </div>
                <p className="pt-1 text-[10px] text-[#64748B]">
                  Tap option or press keypad 1–4.
                </p>
              </div>
            )}

            {screen === "BOOK_CONFIRM" && (
              <div className="flex flex-1 flex-col justify-between space-y-2">
                <div className="space-y-1.5">
                  <p className="font-mono-num text-[11px] font-semibold text-[#0F5132]">
                    CON Reserve Nest Slot
                  </p>
                  <p className="text-[#1E293B]">
                    Child: <strong>{child.name}</strong> ({child.level}, {child.age}y)
                  </p>
                  <p className="text-[#475569]">
                    Hub: Wakulima Market Nest
                  </p>
                  <p className="font-mono-num font-semibold text-[#1E293B]">
                    Fee: KES 100 (M-Pesa STK)
                  </p>
                </div>

                {activeSession && !activeSession.check_out_time ? (
                  <div className="rounded border border-[#BBF7D0] bg-[#ECFDF5] p-2 text-[11px] text-[#0F5132]">
                    Already booked today. OTP:{" "}
                    <span className="font-mono-num font-bold">{activeSession.otp_code}</span>
                  </div>
                ) : (
                  <div className="space-y-1 pt-2">
                    <button
                      type="button"
                      onClick={() => handleKeyPress("1")}
                      className="w-full rounded bg-[#0F5132] px-2.5 py-1.5 text-left text-[11px] font-semibold text-white hover:bg-[#0B3D26]"
                    >
                      1. Approve M-Pesa STK (KES 100)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleKeyPress("0")}
                      className="w-full rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-left text-[11px] text-[#475569]"
                    >
                      0. Back
                    </button>
                  </div>
                )}
              </div>
            )}

            {screen === "STK_PROMPT" && (
              <div className="flex flex-1 flex-col justify-between">
                <div className="rounded-md border border-[#0F5132] bg-white p-2.5 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#0F5132]">
                    M-PESA STK PUSH
                  </p>
                  <p className="text-[11px] text-[#1E293B]">
                    Pay <span className="font-mono-num font-semibold">KES 100</span> to SOKO NEST
                    WAKULIMA for {child.name}.
                  </p>
                  <p className="text-[10px] text-[#64748B]">Enter M-Pesa PIN:</p>
                  <div className="font-mono-num rounded border border-[#CBD5E1] bg-[#FAF9F6] py-1 text-center text-sm tracking-[0.4em] text-[#1E293B]">
                    {"•".repeat(stkPin.length) || "____"}
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setScreen("BOOK_CONFIRM")}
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

            {screen === "BOOKED_SUCCESS" && (
              <div className="flex flex-1 flex-col justify-between space-y-2">
                <div>
                  <p className="font-mono-num text-[11px] font-semibold text-[#0F5132]">
                    END Payment Cleared
                  </p>
                  <p className="mt-1 text-[11px] text-[#475569]">
                    M-Pesa KES 100 received ({displayRef ?? "SOK-PAID"}). Present OTP at Wakulima
                    gate:
                  </p>
                </div>

                <div className="rounded-lg border border-[#0F5132] bg-white py-2.5 text-center">
                  <p className="text-[10px] uppercase tracking-wider text-[#64748B]">Pickup OTP</p>
                  <p className="font-mono-num text-2xl font-bold tracking-[0.25em] text-[#0F5132]">
                    {displayOtp}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openMainMenu}
                  className="w-full rounded border border-[#CBD5E1] bg-white py-1.5 text-[11px] font-medium text-[#1E293B]"
                >
                  Back to Menu
                </button>
              </div>
            )}

            {screen === "OTP_VIEW" && (
              <div className="flex flex-1 flex-col justify-between space-y-2">
                <p className="font-mono-num text-[11px] font-semibold text-[#0F5132]">
                  END Active Pickup OTP
                </p>
                {displayOtp ? (
                  <div className="rounded-lg border border-[#CBD5E1] bg-white p-2.5 text-center space-y-1">
                    <p className="font-mono-num text-2xl font-bold tracking-[0.25em] text-[#0F5132]">
                      {displayOtp}
                    </p>
                    <p className="text-[10px] text-[#475569]">
                      Status:{" "}
                      {activeSession?.verified
                        ? "Verified Child-Day"
                        : activeSession?.check_in_time
                        ? "Checked In at Nest"
                        : "Booked — Ready for Drop-Off"}
                    </p>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#475569]">
                    No active booking for {child.name} today. Press 1 from main menu to book.
                  </p>
                )}

                <div className="rounded bg-[#E8EFEA] p-2 text-[10px] text-[#475569]">
                  Dead-phone fallback: ID{" "}
                  <span className="font-mono-num font-semibold text-[#1E293B]">
                    ****{parent.national_id_last4}
                  </span>{" "}
                  + Word{" "}
                  <span className="font-mono-num font-semibold text-[#1E293B]">
                    {parent.secret_word}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={openMainMenu}
                  className="w-full rounded border border-[#CBD5E1] bg-white py-1.5 text-[11px] font-medium text-[#1E293B]"
                >
                  0. Main Menu
                </button>
              </div>
            )}

            {screen === "VOICE_CALLBACK" && (
              <div className="flex flex-1 flex-col justify-between space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0F5132]">
                    <PhoneCall className="h-3.5 w-3.5" />
                    Kiswahili Callback
                  </span>
                  <span className="font-mono-num text-[10px] text-[#64748B]">
                    {isVoicePlaying ? "LIVE AUDIO" : "ENDED"}
                  </span>
                </div>

                <div className="rounded-lg border border-[#CBD5E1] bg-white p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase text-[#C25934]">
                      {latestReport?.status ?? "Summary"} — {latestReport?.skill_area ?? "Nest"}
                    </span>
                    <Volume2 className="h-3.5 w-3.5 text-[#0F5132]" />
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#1E293B]">
                    {latestReport?.swahili_transcript ??
                      `Habari ${parent.name.split(" ")[0]}. ${child.name} yuko salama Soko Nest.`}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={triggerVoiceCallback}
                    className="rounded bg-[#0F5132] py-1.5 text-[11px] font-semibold text-white"
                  >
                    1. Replay
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopVoice();
                      setScreen("MAIN_MENU");
                    }}
                    className="rounded border border-[#CBD5E1] bg-white py-1.5 text-[11px] font-medium text-[#475569]"
                  >
                    0. End Call
                  </button>
                </div>
              </div>
            )}

            {screen === "CONSENT_VIEW" && (
              <div className="flex flex-1 flex-col justify-between space-y-2">
                <p className="font-mono-num text-[11px] font-semibold text-[#0F5132]">
                  END Trust &amp; Consent
                </p>
                <div className="space-y-1.5 text-[11px] text-[#475569]">
                  <p>
                    Digital Consent:{" "}
                    <strong className="text-[#0F5132]">
                      {parent.consent_granted ? "Verified" : "Pending"}
                    </strong>
                  </p>
                  <p>Zero child photos or child IDs stored.</p>
                  <p>Rest Audio: {parent.sauti_ya_mama_label}</p>
                </div>
                <button
                  type="button"
                  onClick={openMainMenu}
                  className="w-full rounded border border-[#CBD5E1] bg-white py-1.5 text-[11px] font-medium text-[#1E293B]"
                >
                  0. Main Menu
                </button>
              </div>
            )}
          </div>

          {/* LCD Soft Key Footer */}
          <div className="flex items-center justify-between border-t border-[#CBD5E1] bg-[#E8EFEA] px-2.5 py-1 text-[10px] font-semibold text-[#475569]">
            <span>{screen === "IDLE" ? "Call" : "Select"}</span>
            <span>{screen === "IDLE" ? "Clear" : "Back"}</span>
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

      {/* Discreet Demo Shortcuts Beneath Handset */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={openMainMenu}
          className="rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#475569] hover:border-[#0F5132] hover:text-[#0F5132]"
        >
          Open USSD Menu
        </button>
        <button
          type="button"
          onClick={triggerVoiceCallback}
          className="rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#C25934] hover:border-[#C25934]"
        >
          Trigger Report Callback (3)
        </button>
      </div>
    </div>
  );
}
