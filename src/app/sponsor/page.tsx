"use client";

import React, { useMemo } from "react";
import { Building2, MapPin, ShieldCheck } from "lucide-react";
import { BusinessCalculator } from "@/components/sponsor/BusinessCalculator";
import { ImpactKpiStrip } from "@/components/sponsor/ImpactKpiStrip";
import { SponsorNestPanel } from "@/components/sponsor/SponsorNestPanel";
import { VerificationLedger } from "@/components/sponsor/VerificationLedger";
import { useSokoNest } from "@/lib/store/SokoNestContext";
import {
  evaluateSessionVerification,
  PARENT_DAILY_FEE_KES,
  PARTNER_SUBSIDY_PER_DAY_KES,
  PLATFORM_FEE_RATE,
} from "@/lib/verification";

export default function SponsorPage() {
  const { state, sponsorNest } = useSokoNest();
  const nest = state.nests[0];
  const today = new Date().toISOString().slice(0, 10);

  const metrics = useMemo(() => {
    const todaySessions = state.sessions.filter((s) => s.date === today);

    let todayVerifiedChildDays = 0;
    let todaySellingHours = 0;
    let todaySubsidyUnlockedKes = 0;
    let todayPlatformFeeKes = 0;

    for (const session of todaySessions) {
      const payment = state.payments.find((p) => p.booking_id === session.booking_id);
      const evalRes = evaluateSessionVerification(
        session,
        payment,
        state.demo_fast_forward_4h
      );
      const isVerified = session.verified || evalRes.verified;

      if (isVerified) {
        todayVerifiedChildDays += 1;
        todaySellingHours += evalRes.sellingHoursUnlocked || 6;
        todaySubsidyUnlockedKes += PARTNER_SUBSIDY_PER_DAY_KES;
      }

      if (payment?.status === "simulated_paid") {
        const gross = PARENT_DAILY_FEE_KES + (isVerified ? PARTNER_SUBSIDY_PER_DAY_KES : 0);
        todayPlatformFeeKes += Math.round(gross * PLATFORM_FEE_RATE);
      }
    }

    const totalVerifiedChildDays =
      state.historical_verified_child_days + todayVerifiedChildDays;
    const totalSellingHours = state.historical_selling_hours + todaySellingHours;
    const totalSubsidyUnlockedKes = totalVerifiedChildDays * PARTNER_SUBSIDY_PER_DAY_KES;

    const historicalPlatformFee = Math.round(
      state.historical_verified_child_days *
        (PARENT_DAILY_FEE_KES + PARTNER_SUBSIDY_PER_DAY_KES) *
        PLATFORM_FEE_RATE
    );
    const totalPlatformFeeKes = historicalPlatformFee + todayPlatformFeeKes;

    return {
      totalVerifiedChildDays,
      todayVerifiedChildDays,
      totalSellingHours,
      todaySellingHours,
      totalSubsidyUnlockedKes,
      todaySubsidyUnlockedKes,
      totalPlatformFeeKes,
      todayPlatformFeeKes,
    };
  }, [
    state.demo_fast_forward_4h,
    state.historical_selling_hours,
    state.historical_verified_child_days,
    state.payments,
    state.sessions,
    today,
  ]);

  return (
    <div className="space-y-6">
      {/* Executive Header Strip */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#BBF7D0] bg-[#F0F7F4] px-2.5 py-0.5 font-semibold text-[#0F5132]">
                <Building2 className="h-3.5 w-3.5" />
                County &amp; Institutional Outcome Portal
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {nest.name} ({nest.location})
              </span>
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-[#1E293B]">
              Verified-Impact Ledger &amp; Unit Economics
            </h1>
            <p className="text-sm text-[#475569]">
              Real-time municipal and nutrition-partner audit view. Counters tick up live as
              verified OTP check-outs close on <span className="font-mono-num">/tablet</span>.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0F7F4] px-3.5 py-2 text-xs font-semibold text-[#0F5132]">
            <ShieldCheck className="h-4 w-4" />
            <span>Zero-Leakage Outcome Funding Active</span>
          </div>
        </div>
      </section>

      {/* Top Live KPI Strip */}
      <ImpactKpiStrip {...metrics} />

      {/* Ledger + Sponsor a Nest */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 xl:col-span-8">
          <VerificationLedger
            sessions={state.sessions}
            childrenList={state.children}
            payments={state.payments}
            demoFastForward4h={state.demo_fast_forward_4h}
          />
        </div>
        <div className="lg:col-span-5 xl:col-span-4">
          <SponsorNestPanel
            nest={nest}
            pledges={state.sponsor_pledges}
            onSponsorNest={sponsorNest}
          />
        </div>
      </div>

      {/* Interactive Unit Economics Calculator */}
      <BusinessCalculator />
    </div>
  );
}
