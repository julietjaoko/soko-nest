"use client";

import React, { useState } from "react";
import { CheckCircle2, Lock, ShieldCheck, X } from "lucide-react";
import { playTactileTone } from "@/lib/audio";

interface MpesaStkModalProps {
  open: boolean;
  childName: string;
  childLevel: string;
  amountKes: number;
  parentPhone: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function MpesaStkModal({
  open,
  childName,
  childLevel,
  amountKes,
  parentPhone,
  onCancel,
  onConfirm,
}: MpesaStkModalProps) {
  const [pin, setPin] = useState("1234");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim().length < 4 || submitting) return;
    setSubmitting(true);
    playTactileTone("confirm");
    setTimeout(() => {
      setSubmitting(false);
      onConfirm();
    }, 350);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mpesa-stk-title"
    >
      <div className="w-full max-w-sm rounded-xl border border-[#E2E8F0] bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#0F5132] px-4 py-3 text-white rounded-t-xl">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            <span id="mpesa-stk-title" className="text-xs font-semibold tracking-wide uppercase">
              M-Pesa STK Push (Simulated)
            </span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel M-Pesa prompt"
            className="rounded p-1 text-white/80 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] p-3.5 space-y-1.5 text-sm">
            <p className="text-[#475569]">
              Do you want to pay{" "}
              <span className="font-mono-num font-semibold text-[#1E293B]">
                KES {amountKes.toFixed(2)}
              </span>{" "}
              to <span className="font-semibold text-[#1E293B]">SOKO NEST WAKULIMA</span>?
            </p>
            <div className="flex items-center justify-between pt-1 text-xs text-[#64748B]">
              <span>Account</span>
              <span className="font-mono-num font-medium text-[#1E293B]">
                {childName.toUpperCase()}-{childLevel.toUpperCase()}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>Payer Line</span>
              <span className="font-mono-num text-[#1E293B]">{parentPhone}</span>
            </div>
          </div>

          <div>
            <label
              htmlFor="mpesa-pin-input"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#475569]"
            >
              <Lock className="h-3.5 w-3.5 text-[#0F5132]" />
              Enter M-Pesa PIN (Demo pre-filled: 1234)
            </label>
            <input
              id="mpesa-pin-input"
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              className="font-mono-num w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-center text-lg tracking-[0.45em] text-[#1E293B] focus:border-[#0F5132] focus:outline-none"
              placeholder="••••"
              autoFocus
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-medium text-[#475569] hover:bg-[#FAF9F6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pin.length < 4 || submitting}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F5132] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0B3D26] disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{submitting ? "Clearing..." : `Pay KES ${amountKes}`}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
