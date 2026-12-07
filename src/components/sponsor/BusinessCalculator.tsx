"use client";

import React, { useMemo, useState } from "react";
import { Calculator, RotateCcw, TrendingUp } from "lucide-react";
import {
  calculateHubEconomics,
  formatKes,
  HubEconomicsInputs,
  SPEC_BASELINE_ECONOMICS,
} from "@/lib/economics";

export function BusinessCalculator() {
  const [inputs, setInputs] = useState<HubEconomicsInputs>(SPEC_BASELINE_ECONOMICS);

  const output = useMemo(() => calculateHubEconomics(inputs), [inputs]);

  const updateField = <K extends keyof HubEconomicsInputs>(
    key: K,
    value: HubEconomicsInputs[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  };

  const isSurplus = output.hubNetSurplusKes >= 0;

  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-[#0F5132]" />
            <h2 className="text-base font-semibold text-[#1E293B]">
              Interactive Unit Economics &amp; Hub Viability Calculator
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Pre-loaded with baseline Nairobi market assumptions (20 daily slots &times; 26
            operating days = 520 child-days/mo; 24&ndash;25 enrolled children buffered for
            ~80&ndash;85% natural attendance).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setInputs(SPEC_BASELINE_ECONOMICS)}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#475569] hover:border-[#CBD5E1] hover:text-[#1E293B]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset SPEC Baseline</span>
        </button>
      </div>

      {/* Top 3 Unit-Economics Summary Tiles */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] p-4">
          <p className="text-[11px] font-medium text-[#64748B]">Unit Cost / Child-Day</p>
          <p className="font-mono-num mt-1 text-xl font-bold text-[#1E293B]">
            {formatKes(output.unitCostPerChildDayKes, 2)}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">
            Monthly costs &divide; {output.monthlyChildDays} child-days
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] p-4">
          <p className="text-[11px] font-medium text-[#64748B]">
            Institutional Funding Gap / Day
          </p>
          <p
            className={`font-mono-num mt-1 text-xl font-bold ${
              inputs.partnerSubsidyKes >= Math.max(0, output.fundingGapPerChildDayKes)
                ? "text-[#0F5132]"
                : "text-[#C25934]"
            }`}
          >
            {formatKes(Math.max(0, output.fundingGapPerChildDayKes), 2)}
          </p>
          <p className="mt-1 text-[11px] text-[#475569]">
            {inputs.partnerSubsidyKes >= Math.max(0, output.fundingGapPerChildDayKes) ? (
              <span className="font-medium text-[#0F5132]">
                Covered by {formatKes(inputs.partnerSubsidyKes)} subsidy (+
                {formatKes(
                  inputs.partnerSubsidyKes - Math.max(0, output.fundingGapPerChildDayKes),
                  2
                )}
                /day buffer)
              </span>
            ) : (
              <span>Unit cost minus mother&apos;s {formatKes(inputs.motherDailyFeeKes)} fee</span>
            )}
          </p>
        </div>

        <div
          className={`rounded-lg border p-4 ${
            isSurplus
              ? "border-[#BBF7D0] bg-[#F0F7F4]"
              : "border-[#FECACA] bg-[#FEF2F2]"
          }`}
        >
          <p className="text-[11px] font-medium text-[#475569]">Monthly Hub Net Surplus</p>
          <p
            className={`font-mono-num mt-1 text-xl font-bold ${
              isSurplus ? "text-[#0F5132]" : "text-[#B91C1C]"
            }`}
          >
            {isSurplus ? "+" : ""}
            {formatKes(output.hubNetSurplusKes)}
          </p>
          <p className="mt-1 text-[11px] text-[#475569]">
            {isSurplus
              ? "Retained locally by hub host & caregivers"
              : "Adjust subsidy, attendance, or daily fee"}
          </p>
        </div>
      </div>

      {/* Main Split: Sliders Left + Monthly P&L Statement Right */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Interactive Sliders */}
        <div className="lg:col-span-5 space-y-4 rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
            Model Parameters
          </h3>

          {[
            {
              label: "Mother Daily Fee (Lipa na M-Pesa Till — KES 0 fee)",
              valueDisplay: formatKes(inputs.motherDailyFeeKes),
              min: 50,
              max: 200,
              step: 5,
              value: inputs.motherDailyFeeKes,
              onChange: (v: number) => updateField("motherDailyFeeKes", v),
            },
            {
              label: "Partner Outcome Subsidy / Verified Day",
              valueDisplay: formatKes(inputs.partnerSubsidyKes),
              min: 0,
              max: 100,
              step: 5,
              value: inputs.partnerSubsidyKes,
              onChange: (v: number) => updateField("partnerSubsidyKes", v),
            },
            {
              label: "Daily Filled Slots / Hub",
              note: "24–25 enrolled children buffered for ~80–85% natural attendance (520 child-days/mo)",
              valueDisplay: `${inputs.enrolledChildren} slots`,
              min: 10,
              max: 35,
              step: 1,
              value: inputs.enrolledChildren,
              onChange: (v: number) => updateField("enrolledChildren", v),
            },
            {
              label: "Operating Market Days / Month",
              valueDisplay: `${inputs.operatingDays} days`,
              min: 20,
              max: 30,
              step: 1,
              value: inputs.operatingDays,
              onChange: (v: number) => updateField("operatingDays", v),
            },
            {
              label: "Paid Core Caregivers (KES 23k/mo each)",
              valueDisplay: `${inputs.caregiverCount} staff`,
              min: 1,
              max: 4,
              step: 1,
              value: inputs.caregiverCount,
              onChange: (v: number) => updateField("caregiverCount", v),
            },
            {
              label: "Fortified Porridge Cost / Child-Day",
              valueDisplay: formatKes(inputs.porridgeCostPerDayKes),
              min: 10,
              max: 40,
              step: 1,
              value: inputs.porridgeCostPerDayKes,
              onChange: (v: number) => updateField("porridgeCostPerDayKes", v),
            },
            {
              label: "Soko Nest Platform Fee (%)",
              valueDisplay: `${Math.round(inputs.platformFeeRate * 100)}%`,
              min: 5,
              max: 15,
              step: 1,
              value: Math.round(inputs.platformFeeRate * 100),
              onChange: (v: number) => updateField("platformFeeRate", v / 100),
            },
          ].map((slider) => (
            <div key={slider.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#475569]">{slider.label}</span>
                <span className="font-mono-num font-semibold text-[#1E293B]">
                  {slider.valueDisplay}
                </span>
              </div>
              <input
                type="range"
                min={slider.min}
                max={slider.max}
                step={slider.step}
                value={slider.value}
                onChange={(e) => slider.onChange(Number(e.target.value))}
                className="w-full cursor-pointer accent-[#0F5132]"
              />
              {"note" in slider && slider.note && (
                <p className="text-[11px] leading-snug text-[#64748B]">{slider.note}</p>
              )}
            </div>
          ))}
        </div>

        {/* Full Monthly Hub P&L Statement */}
        <div className="lg:col-span-7 space-y-4">
          <div className="overflow-hidden rounded-lg border border-[#E2E8F0]">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  <th className="px-4 py-2.5 text-left">Monthly Hub Line Item</th>
                  <th className="px-4 py-2.5 text-left">Basis</th>
                  <th className="px-4 py-2.5 text-right">Monthly (KES)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                <tr>
                  <td className="px-4 py-2.5 font-medium text-[#1E293B]">Mother Daily Fees</td>
                  <td className="px-4 py-2.5 font-mono-num text-[#64748B]">
                    {inputs.motherDailyFeeKes} &times; {output.monthlyChildDays}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono-num font-semibold text-[#1E293B]">
                    {output.motherFeesTotalKes.toLocaleString("en-KE")}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-[#1E293B]">
                    Verified Partner Subsidy
                  </td>
                  <td className="px-4 py-2.5 font-mono-num text-[#64748B]">
                    {inputs.partnerSubsidyKes} &times; {output.monthlyChildDays}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono-num font-semibold text-[#1E293B]">
                    {output.partnerSubsidyTotalKes.toLocaleString("en-KE")}
                  </td>
                </tr>
                <tr className="bg-[#F0F7F4] font-semibold">
                  <td className="px-4 py-2.5 text-[#0F5132]">Gross Hub Revenue</td>
                  <td className="px-4 py-2.5 text-[#0F5132]">Total Hub Inflow</td>
                  <td className="px-4 py-2.5 text-right font-mono-num text-[#0F5132]">
                    {output.grossHubRevenueKes.toLocaleString("en-KE")}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">Paid Core Caregivers</td>
                  <td className="px-4 py-2.5 font-mono-num text-[#64748B]">
                    {inputs.caregiverCount} &times;{" "}
                    {inputs.caregiverMonthlyWageKes.toLocaleString("en-KE")}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono-num text-[#1E293B]">
                    {output.caregiverWagesTotalKes.toLocaleString("en-KE")}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">Fortified Porridge (10:00 AM)</td>
                  <td className="px-4 py-2.5 font-mono-num text-[#64748B]">
                    {inputs.porridgeCostPerDayKes} &times; {output.monthlyChildDays}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono-num text-[#1E293B]">
                    {output.porridgeTotalKes.toLocaleString("en-KE")}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">Host Facility Space / Utilities</td>
                  <td className="px-4 py-2.5 text-[#64748B]">Community annex allotment</td>
                  <td className="px-4 py-2.5 text-right font-mono-num text-[#1E293B]">
                    {output.facilityUtilitiesKes.toLocaleString("en-KE")}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">
                    Sanitation, Supplies &amp; Data
                  </td>
                  <td className="px-4 py-2.5 text-[#64748B]">Soap, chalk, KES 500 data</td>
                  <td className="px-4 py-2.5 text-right font-mono-num text-[#1E293B]">
                    {output.sanitationSuppliesDataKes.toLocaleString("en-KE")}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">
                    Child Accident Micro-Insurance
                  </td>
                  <td className="px-4 py-2.5 font-mono-num text-[#64748B]">
                    {inputs.microInsurancePerDayKes} &times; {output.monthlyChildDays}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono-num text-[#1E293B]">
                    {output.microInsuranceTotalKes.toLocaleString("en-KE")}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">
                    Soko Nest Platform Fee ({Math.round(inputs.platformFeeRate * 100)}%)
                  </td>
                  <td className="px-4 py-2.5 text-[#64748B]">Gross hub throughput</td>
                  <td className="px-4 py-2.5 text-right font-mono-num text-[#1E293B]">
                    {output.platformFeeKes.toLocaleString("en-KE")}
                  </td>
                </tr>
                <tr className="bg-[#FAF9F6] font-semibold">
                  <td className="px-4 py-2.5 text-[#1E293B]">Total Hub Operational Costs</td>
                  <td className="px-4 py-2.5 text-[#64748B]">Total Hub Outflow</td>
                  <td className="px-4 py-2.5 text-right font-mono-num text-[#1E293B]">
                    {output.totalOperationalCostsKes.toLocaleString("en-KE")}
                  </td>
                </tr>
                <tr
                  className={`font-bold ${
                    isSurplus
                      ? "bg-[#ECFDF5] text-[#0F5132]"
                      : "bg-[#FEF2F2] text-[#B91C1C]"
                  }`}
                >
                  <td className="px-4 py-3">Hub Net Surplus</td>
                  <td className="px-4 py-3 font-normal">Local host &amp; staff reserve</td>
                  <td className="px-4 py-3 text-right font-mono-num text-sm">
                    {isSurplus ? "+" : ""}
                    {output.hubNetSurplusKes.toLocaleString("en-KE")}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Network Unit Economics at Scale */}
          <div className="rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E293B]">
                <TrendingUp className="h-4 w-4 text-[#0F5132]" />
                <span>Soko Nest Platform Economics at Scale (35–40 Active Nests)</span>
              </div>
              <p className="text-xs text-[#64748B]">
                After low-cost SMS (~{formatKes(output.smsCostPerHubKes)}/hub/mo) &amp; shared
                USSD channel rental (~{formatKes(output.sharedUssdFixedRentalKes)}/mo platform-wide
                fixed cost):{" "}
                <strong className="font-mono-num text-[#1E293B]">
                  ~{formatKes(output.platformNetMarginPerHubKes)}/hub/mo
                </strong>
              </p>
            </div>

            <div className="text-right">
              <p className="text-[11px] font-medium text-[#64748B]">Monthly Net Platform Revenue</p>
              <p className="font-mono-num text-base font-bold text-[#0F5132]">
                {formatKes(output.networkRevenue35HubsKes)} –{" "}
                {formatKes(output.networkRevenue40HubsKes)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
