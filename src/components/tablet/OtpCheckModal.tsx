"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Delete,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { playTactileTone } from "@/lib/audio";
import { CheckActionResult } from "@/lib/store/SokoNestContext";
import { Child, Parent, Session } from "@/lib/types";

interface OtpCheckModalProps {
  open: boolean;
  session: Session | null;
  child: Child | null;
  parent: Parent | null;
  demoFastForward4h: boolean;
  onClose: () => void;
  onSubmitOtp: (
    sessionId: string,
    otp: string,
    options?: { earlyMedicalPickup?: boolean }
  ) => CheckActionResult;
  onSubmitOverride: (
    sessionId: string,
    nationalIdLast4: string,
    secretWord: string,
    reason: string,
    options?: { earlyMedicalPickup?: boolean }
  ) => CheckActionResult;
}

const OVERRIDE_REASONS = [
  "Dead phone battery at market pickup",
  "Phone left at market stall",
  "Temporary SIM / network outage",
];

export function OtpCheckModal({
  open,
  session,
  child,
  parent,
  demoFastForward4h,
  onClose,
  onSubmitOtp,
  onSubmitOverride,
}: OtpCheckModalProps) {
  const [tab, setTab] = useState<"otp" | "override">("otp");
  const [otp, setOtp] = useState("");
  const [idLast4, setIdLast4] = useState("");
  const [secretWord, setSecretWord] = useState("");
  const [overrideReason, setOverrideReason] = useState(OVERRIDE_REASONS[0]);
  const [earlyMedicalPickup, setEarlyMedicalPickup] = useState(false);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [successNote, setSuccessNote] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !session || !child || !parent) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOtp("");
        setIdLast4("");
        setSecretWord("");
        setAlertMessage(null);
        setSuccessNote(null);
        setEarlyMedicalPickup(false);
        setTab("otp");
        onClose();
        return;
      }

      if (tab !== "otp") return;
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === "INPUT" || targetTag === "SELECT" || targetTag === "TEXTAREA") return;

      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        playTactileTone("tap");
        setAlertMessage(null);
        setOtp((prev) => (prev.length < 4 ? prev + e.key : prev));
      } else if (e.key === "Backspace") {
        e.preventDefault();
        playTactileTone("tap");
        setAlertMessage(null);
        setOtp((prev) => prev.slice(0, -1));
      } else if (e.key === "Enter" && otp.length === 4) {
        e.preventDefault();
        const result = onSubmitOtp(session.id, otp, { earlyMedicalPickup });
        if (!result.ok) {
          playTactileTone("alert");
          setAlertMessage(
            result.error ??
              "SECURITY ALERT: Wrong Pickup OTP. Release blocked and alert SMS sent to mother."
          );
          setOtp("");
          return;
        }
        playTactileTone("confirm");
        setAlertMessage(null);
        setSuccessNote(
          result.earlyMedicalPickup
            ? `${child.name} released immediately (early_medical_pickup logged; KES 40 partner subsidy not claimed).`
            : result.verified
            ? `${child.name} picked up safely. Verified Child-Day synced to Sponsor Ledger (+KES 40 subsidy unlocked).`
            : `${child.name} checked out. ${result.reason ?? ""}`
        );
        setTimeout(() => {
          setOtp("");
          setIdLast4("");
          setSecretWord("");
          setAlertMessage(null);
          setSuccessNote(null);
          setEarlyMedicalPickup(false);
          setTab("otp");
          onClose();
        }, 1200);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, tab, otp, session, child, parent, earlyMedicalPickup, onClose, onSubmitOtp]);

  if (!open || !session || !child || !parent) return null;

  const resetAndClose = () => {
    setOtp("");
    setIdLast4("");
    setSecretWord("");
    setAlertMessage(null);
    setSuccessNote(null);
    setEarlyMedicalPickup(false);
    setTab("otp");
    onClose();
  };

  const handleDigit = (digit: string) => {
    playTactileTone("tap");
    setAlertMessage(null);
    setOtp((prev) => (prev.length < 4 ? prev + digit : prev));
  };

  const handleBackspace = () => {
    playTactileTone("tap");
    setAlertMessage(null);
    setOtp((prev) => prev.slice(0, -1));
  };

  const handleVerifyOtp = (codeOverride?: string) => {
    const codeToTest = codeOverride ?? otp;
    if (codeToTest.length < 4) return;

    const result = onSubmitOtp(session.id, codeToTest, { earlyMedicalPickup });
    if (!result.ok) {
      playTactileTone("alert");
      setAlertMessage(
        result.error ??
          "SECURITY ALERT: Wrong Pickup OTP. Release blocked and alert SMS sent to mother."
      );
      setOtp("");
      return;
    }

    playTactileTone("confirm");
    setAlertMessage(null);
    setSuccessNote(
      result.earlyMedicalPickup
        ? `${child.name} released immediately (early_medical_pickup logged; KES 40 partner subsidy not claimed).`
        : result.verified
        ? `${child.name} picked up safely. Verified Child-Day synced to Sponsor Ledger (+KES 40 subsidy unlocked).`
        : `${child.name} checked out. ${result.reason ?? ""}`
    );
    setTimeout(() => {
      resetAndClose();
    }, 1200);
  };

  const handleVerifyOverride = (e: React.FormEvent) => {
    e.preventDefault();
    const result = onSubmitOverride(session.id, idLast4, secretWord, overrideReason, {
      earlyMedicalPickup,
    });
    if (!result.ok) {
      playTactileTone("alert");
      setAlertMessage(
        result.error ??
          "SECURITY ALERT: National ID or secret word mismatch. Release blocked and alert SMS sent to mother."
      );
      return;
    }

    playTactileTone("confirm");
    setAlertMessage(null);
    setSuccessNote(
      result.earlyMedicalPickup
        ? "Dead-Phone Override & Early Medical Pickup logged. Child released immediately."
        : result.verified
        ? "Dead-Phone Override verified & audit-logged. Child-Day verified on Sponsor Ledger."
        : `Dead-Phone Override logged. ${result.reason ?? ""}`
    );
    setTimeout(() => {
      resetAndClose();
    }, 1200);
  };

  const isAlert = Boolean(alertMessage);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="otp-modal-heading"
    >
      <div
        className={`w-full max-w-md rounded-xl border-2 bg-white shadow-sm transition-colors ${
          isAlert ? "border-[#B91C1C]" : "border-[#E2E8F0]"
        }`}
      >
        {/* Header — switches strictly to Muted Crimson #B91C1C on Wrong-OTP Alert */}
        <div
          className={`flex items-center justify-between rounded-t-[10px] px-5 py-3.5 text-white ${
            isAlert ? "bg-[#B91C1C]" : "bg-[#1E293B]"
          }`}
        >
          <div className="flex items-center gap-2">
            {isAlert ? (
              <ShieldAlert className="h-5 w-5" />
            ) : (
              <KeyRound className="h-4 w-4" />
            )}
            <div>
              <h2 id="otp-modal-heading" className="text-sm font-semibold">
                {isAlert
                  ? "SECURITY ALERT — RELEASE BLOCKED"
                  : `Secret Pickup Check-Out — ${child.name}`}
              </h2>
              <p className="text-[11px] text-white/80">
                Ask {parent.name} for her secret 4-digit SMS Pickup OTP
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close pickup check-out modal"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs: Secret Pickup OTP vs Dead-Phone Fallback Override */}
        <div className="grid grid-cols-2 border-b border-[#E2E8F0] bg-[#FAF9F6] p-1">
          <button
            type="button"
            onClick={() => {
              setTab("otp");
              setAlertMessage(null);
            }}
            className={`min-h-[48px] rounded-lg text-xs font-semibold transition-colors ${
              tab === "otp"
                ? "bg-white text-[#1E293B] border border-[#E2E8F0]"
                : "text-[#64748B] hover:text-[#1E293B]"
            }`}
          >
            Mother&apos;s Secret OTP
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("override");
              setAlertMessage(null);
            }}
            className={`min-h-[48px] rounded-lg text-xs font-semibold transition-colors ${
              tab === "override"
                ? "bg-white text-[#C25934] border border-[#E2E8F0]"
                : "text-[#64748B] hover:text-[#1E293B]"
            }`}
          >
            Dead-Phone Fallback
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Wrong-OTP Crimson Security Banner */}
          {alertMessage && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-lg border-2 border-[#B91C1C] bg-[#FEF2F2] p-3.5 text-xs text-[#991B1B]"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" />
              <div className="space-y-1">
                <p className="font-bold uppercase tracking-wide text-[#B91C1C]">
                  Wrong OTP Security Alert — SMS Sent to Mother
                </p>
                <p className="leading-relaxed">{alertMessage}</p>
              </div>
            </div>
          )}

          {/* Success Confirmation */}
          {successNote && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#BBF7D0] bg-[#ECFDF5] p-3.5 text-xs text-[#0F5132]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="font-medium leading-relaxed">{successNote}</p>
            </div>
          )}

          {/* Optional Early Medical Pickup Checkbox */}
          <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] px-3.5 py-2.5">
            <input
              type="checkbox"
              checked={earlyMedicalPickup}
              onChange={(e) => setEarlyMedicalPickup(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] accent-[#C25934]"
            />
            <div className="text-xs leading-snug">
              <span className="font-semibold text-[#1E293B]">Early Medical Pickup</span>
              <p className="mt-0.5 text-[11px] text-[#64748B]">
                Releases child immediately with <span className="font-mono-num">early_medical_pickup</span>{" "}
                tag. The 4-hour rule governs only unlocking the KES 40 partner subsidy.
              </p>
            </div>
          </label>

          {tab === "otp" ? (
            <div className="space-y-4">
              {/* 4-Digit Monospace Code Display */}
              <div className="grid grid-cols-4 gap-2.5">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`font-mono-num flex h-14 items-center justify-center rounded-lg border-2 text-2xl font-bold ${
                      isAlert
                        ? "border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C]"
                        : otp[idx]
                        ? "border-[#0F5132] bg-[#F0F7F4] text-[#0F5132]"
                        : "border-[#E2E8F0] bg-[#FAF9F6] text-[#94A3B8]"
                    }`}
                  >
                    {otp[idx] ?? "•"}
                  </div>
                ))}
              </div>

              {/* Touch Keypad (>=48px tap targets) */}
              <div className="grid grid-cols-3 gap-2">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => handleDigit(digit)}
                    className="font-mono-num min-h-[52px] rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] text-lg font-semibold text-[#1E293B] hover:border-[#CBD5E1] hover:bg-white active:bg-[#E2E8F0]"
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const wrong = session.otp_code === "9999" ? "1111" : "9999";
                    handleVerifyOtp(wrong);
                  }}
                  title="Demo shortcut to trigger Wrong-OTP crimson alert and parent SMS"
                  className="min-h-[52px] rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2 text-[11px] font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
                >
                  Test Wrong
                </button>
                <button
                  type="button"
                  onClick={() => handleDigit("0")}
                  className="font-mono-num min-h-[52px] rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] text-lg font-semibold text-[#1E293B] hover:border-[#CBD5E1] hover:bg-white active:bg-[#E2E8F0]"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handleBackspace}
                  aria-label="Delete last digit"
                  className="flex min-h-[52px] items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] text-[#475569] hover:bg-white"
                >
                  <Delete className="h-5 w-5" />
                </button>
              </div>

              <button
                type="button"
                disabled={otp.length < 4}
                onClick={() => handleVerifyOtp()}
                className="min-h-[52px] w-full rounded-lg bg-[#0F5132] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0B3D26] disabled:bg-[#E2E8F0] disabled:text-[#64748B]"
              >
                Verify Secret OTP &amp; Release Child
              </button>

              <p className="text-center text-[11px] text-[#64748B]">
                OTP is kept strictly secret from caregivers — mother reads it from her SMS inbox
                (<span className="font-mono-num">*384*35481#</span>).{" "}
                {demoFastForward4h
                  ? "(Demo +4h active: unlocks KES 40 subsidy)"
                  : "(Strict 4h rule active)"}
              </p>
            </div>
          ) : (
            <form onSubmit={handleVerifyOverride} className="space-y-3.5">
              <div className="rounded-lg border border-[#FED7AA] bg-[#FDF4F0] p-3 text-xs text-[#9A3412]">
                <p className="font-semibold text-[#C25934]">
                  Authenticated Dead-Phone Fallback Protocol
                </p>
                <p className="mt-0.5 leading-relaxed">
                  Used when a trader&apos;s feature-phone battery dies. Both National ID (last 4
                  digits) and verbal secret word are required and written to the audit log.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#475569]">
                  Guardian National ID (Last 4 Digits)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  value={idLast4}
                  onChange={(e) => {
                    setAlertMessage(null);
                    setIdLast4(e.target.value.replace(/\D/g, "").slice(0, 4));
                  }}
                  placeholder="4 digits"
                  className="font-mono-num min-h-[48px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-base tracking-widest text-[#1E293B] focus:border-[#0F5132] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#475569]">
                  Verbal Secret Word (Spoken by Mother)
                </label>
                <input
                  type="text"
                  required
                  value={secretWord}
                  onChange={(e) => {
                    setAlertMessage(null);
                    setSecretWord(e.target.value.toUpperCase());
                  }}
                  placeholder="Enter secret word"
                  className="font-mono-num min-h-[48px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm uppercase tracking-wider text-[#1E293B] focus:border-[#0F5132] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#475569]">
                  Audit Log Reason
                </label>
                <select
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  className="min-h-[48px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#1E293B] focus:border-[#0F5132] focus:outline-none"
                >
                  {OVERRIDE_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-lg bg-[#C25934] px-4 text-sm font-semibold text-white hover:bg-[#A84928]"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Authorize Override &amp; Release Child</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
