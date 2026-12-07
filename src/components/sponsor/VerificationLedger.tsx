"use client";

import React from "react";
import { CheckCircle2, Clock, ShieldAlert, ShieldCheck } from "lucide-react";
import { Child, Payment, Session } from "@/lib/types";
import { evaluateSessionVerification } from "@/lib/verification";

interface VerificationLedgerProps {
  sessions: Session[];
  childrenList: Child[];
  payments: Payment[];
  demoFastForward4h: boolean;
}

function formatTime(iso: string | null): string {
  if (!iso) return "--:--";
  try {
    return new Date(iso).toLocaleTimeString("en-KE", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "--:--";
  }
}

export function VerificationLedger({
  sessions,
  childrenList,
  payments,
  demoFastForward4h,
}: VerificationLedgerProps) {
  const today = new Date().toISOString().slice(0, 10);
  const todaySessions = sessions.filter((s) => s.date === today);

  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#0F5132]" />
            <h2 className="text-sm font-semibold text-[#1E293B]">
              Live Zero-Leakage Outcome Ledger (Today&apos;s Sessions)
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Anti-Collusion Rule: Partner subsidy (KES 40) unlocks only when maternal M-Pesa fee
            clears AND caregiver 1-tap check-in and secret Pickup OTP check-out span &ge;4 hours.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#475569]">
          Zero-PII Synthetic Aliases
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
              <th className="px-5 py-3">Child Alias</th>
              <th className="px-4 py-3">Lipa na M-Pesa Till (KES 0 Fee)</th>
              <th className="px-4 py-3">Check-In / Pickup</th>
              <th className="px-4 py-3">Gate Method</th>
              <th className="px-4 py-3">Verification Status</th>
              <th className="px-5 py-3 text-right">Subsidy Unlocked</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {todaySessions.map((session) => {
              const child = childrenList.find((c) => c.id === session.child_id);
              const payment = payments.find((p) => p.booking_id === session.booking_id);
              const evaluation = evaluateSessionVerification(
                session,
                payment,
                demoFastForward4h
              );
              const isVerified = session.verified || evaluation.verified;

              return (
                <tr key={session.id} className="hover:bg-[#FAF9F6]/60">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[#1E293B]">{child?.name ?? "Child"}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {child?.level ?? "Sprout"} • {child?.age ?? 3}y
                    </p>
                  </td>

                  <td className="px-4 py-3.5">
                    {payment ? (
                      <div>
                        <p className="font-mono-num font-semibold text-[#0F5132]">
                          KES {payment.amount_kes} Cleared
                        </p>
                        <p className="font-mono-num text-[11px] text-[#64748B]">
                          {payment.mpesa_ref}
                        </p>
                      </div>
                    ) : (
                      <span className="text-[#64748B]">Unpaid</span>
                    )}
                  </td>

                  <td className="px-4 py-3.5 font-mono-num text-[#1E293B]">
                    <span>{formatTime(session.check_in_time)}</span>
                    <span className="mx-1.5 text-[#94A3B8]">&rarr;</span>
                    <span>{formatTime(session.check_out_time)}</span>
                    {session.check_out_time && (
                      <p className="text-[11px] text-[#64748B]">
                        {(evaluation.elapsedMinutes / 60).toFixed(1)} hrs logged
                      </p>
                    )}
                  </td>

                  <td className="px-4 py-3.5">
                    {session.override_used ? (
                      <span className="inline-flex items-center gap-1 rounded border border-[#FED7AA] bg-[#FDF4F0] px-2 py-0.5 text-[11px] font-medium text-[#C25934]">
                        <ShieldAlert className="h-3 w-3" />
                        Override Audited
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                        1-Tap In + Pickup OTP
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3.5">
                    {isVerified ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#BBF7D0] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#0F5132]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Verified Child-Day
                      </span>
                    ) : session.early_medical_pickup ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-semibold text-[#475569]">
                        <Clock className="h-3.5 w-3.5" />
                        Early Medical Pickup
                      </span>
                    ) : session.check_out_time ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#FED7AA] bg-[#FDF4F0] px-2.5 py-1 text-[11px] font-semibold text-[#C25934]">
                        <Clock className="h-3.5 w-3.5" />
                        Held (&lt;4h Rule)
                      </span>
                    ) : session.check_in_time ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#475569]">
                        <Clock className="h-3.5 w-3.5" />
                        In Nest — Awaiting Pickup
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#64748B]">
                        Booked — Awaiting Drop-Off
                      </span>
                    )}
                  </td>

                  <td className="px-5 py-3.5 text-right font-mono-num">
                    <span
                      className={`text-sm font-bold ${
                        isVerified ? "text-[#0F5132]" : "text-[#94A3B8]"
                      }`}
                    >
                      {isVerified ? "KES 40" : "KES 0"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
