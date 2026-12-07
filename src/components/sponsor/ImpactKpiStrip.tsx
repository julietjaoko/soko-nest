"use client";

import React from "react";
import { Banknote, CheckCircle2, Clock, Percent } from "lucide-react";
import { formatKes } from "@/lib/economics";

interface ImpactKpiStripProps {
  totalVerifiedChildDays: number;
  todayVerifiedChildDays: number;
  totalSellingHours: number;
  todaySellingHours: number;
  totalSubsidyUnlockedKes: number;
  todaySubsidyUnlockedKes: number;
  totalPlatformFeeKes: number;
  todayPlatformFeeKes: number;
}

export function ImpactKpiStrip({
  totalVerifiedChildDays,
  todayVerifiedChildDays,
  totalSellingHours,
  todaySellingHours,
  totalSubsidyUnlockedKes,
  todaySubsidyUnlockedKes,
  totalPlatformFeeKes,
  todayPlatformFeeKes,
}: ImpactKpiStripProps) {
  const cards = [
    {
      label: "Verified Child-Days",
      value: totalVerifiedChildDays.toLocaleString("en-KE"),
      delta: `+${todayVerifiedChildDays} verified today`,
      sub: "M-Pesa cleared + >=4h OTP proof",
      icon: CheckCircle2,
      accent: "text-[#0F5132]",
    },
    {
      label: "Selling Hours Unlocked",
      value: `${totalSellingHours.toLocaleString("en-KE", { maximumFractionDigits: 1 })} hrs`,
      delta: `+${todaySellingHours.toFixed(1)} hrs today`,
      sub: "Uninterrupted market trade for mothers",
      icon: Clock,
      accent: "text-[#C25934]",
    },
    {
      label: "Partner Subsidy Unlocked",
      value: formatKes(totalSubsidyUnlockedKes),
      delta: `+${formatKes(todaySubsidyUnlockedKes)} today`,
      sub: "KES 40 / verified child-day (zero leakage)",
      icon: Banknote,
      accent: "text-[#0F5132]",
    },
    {
      label: "Soko Nest Platform Fee (10%)",
      value: formatKes(totalPlatformFeeKes),
      delta: `+${formatKes(todayPlatformFeeKes)} today`,
      sub: "10% of gross hub throughput",
      icon: Percent,
      accent: "text-[#1E293B]",
    },
  ];

  return (
    <section
      aria-label="Live verified impact metrics"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl border border-[#E2E8F0] bg-white p-5 flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-medium text-[#64748B]">{card.label}</p>
              <Icon className={`h-4 w-4 shrink-0 ${card.accent}`} />
            </div>

            <div className="mt-3">
              <p className="font-mono-num text-2xl font-bold tracking-tight text-[#1E293B]">
                {card.value}
              </p>
              <p className="font-mono-num mt-1 text-xs font-semibold text-[#0F5132]">
                {card.delta}
              </p>
            </div>

            <p className="mt-3 border-t border-[#E2E8F0] pt-2.5 text-[11px] text-[#64748B]">
              {card.sub}
            </p>
          </div>
        );
      })}
    </section>
  );
}
