"use client";

import React, { useState } from "react";
import { Building2, CheckCircle2, PackageCheck } from "lucide-react";
import { playTactileTone } from "@/lib/audio";
import { formatKes, LAUNCH_KIT_ITEMS, LAUNCH_KIT_TOTAL_KES } from "@/lib/economics";
import { Nest, SponsorPledge } from "@/lib/types";

interface SponsorNestPanelProps {
  nest: Nest;
  pledges: SponsorPledge[];
  onSponsorNest: (nestId: string, sponsorName: string, amountKes: number) => void;
}

export function SponsorNestPanel({
  nest,
  pledges,
  onSponsorNest,
}: SponsorNestPanelProps) {
  const [sponsorName, setSponsorName] = useState("KCB Foundation / County ECD");
  const [amountKes, setAmountKes] = useState(5500);
  const [justPledged, setJustPledged] = useState<string | null>(null);

  const remainingGap = Math.max(0, LAUNCH_KIT_TOTAL_KES - nest.sponsored_capex_kes);
  const progressPct = Math.min(
    100,
    Math.round((nest.sponsored_capex_kes / LAUNCH_KIT_TOTAL_KES) * 100)
  );

  const handlePledge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sponsorName.trim() || amountKes <= 0) return;
    onSponsorNest(nest.id, sponsorName.trim(), amountKes);
    playTactileTone("confirm");
    setJustPledged(`${formatKes(amountKes)} pledged by ${sponsorName.trim()}.`);
    setTimeout(() => setJustPledged(null), 4000);
  };

  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <PackageCheck className="h-4 w-4 text-[#0F5132]" />
            <h2 className="text-sm font-semibold text-[#1E293B]">
              Sponsor a Nest — One-Time Hub Launch Kit CapEx
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Total Launch Kit: <strong className="font-mono-num text-[#1E293B]">KES 27,000</strong>{" "}
            (~$210 USD) equips one 20-child market nest from day one.
          </p>
        </div>

        <span className="font-mono-num rounded-md border border-[#BBF7D0] bg-[#F0F7F4] px-2.5 py-1 text-xs font-semibold text-[#0F5132]">
          {progressPct}% Funded
        </span>
      </div>

      {/* Live Progress Toward KES 27,000 */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#475569]">
            Funded:{" "}
            <strong className="font-mono-num text-[#0F5132]">
              {formatKes(nest.sponsored_capex_kes)}
            </strong>
          </span>
          <span className="text-[#475569]">
            Sponsor Gap:{" "}
            <strong className="font-mono-num text-[#C25934]">
              {formatKes(remainingGap)}
            </strong>
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
          <div
            style={{ width: `${progressPct}%` }}
            className="h-full rounded-full bg-[#0F5132] transition-all duration-300"
          />
        </div>
      </div>

      {/* Exact Itemized CapEx Breakdown from SPEC.md */}
      <div className="rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] divide-y divide-[#E2E8F0]">
        {LAUNCH_KIT_ITEMS.map((row) => (
          <div
            key={row.id}
            className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
          >
            <span className="text-[#475569]">{row.item}</span>
            <span className="font-mono-num shrink-0 font-semibold text-[#1E293B]">
              {formatKes(row.costKes)}
            </span>
          </div>
        ))}
        <div className="flex items-center justify-between bg-white px-3.5 py-2.5 text-xs font-semibold rounded-b-lg">
          <span className="text-[#1E293B]">Total One-Time Launch Kit</span>
          <span className="font-mono-num text-[#0F5132]">
            {formatKes(LAUNCH_KIT_TOTAL_KES)}
          </span>
        </div>
      </div>

      {/* Sponsor Action Form */}
      <form onSubmit={handlePledge} className="space-y-3 border-t border-[#E2E8F0] pt-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-[#475569]">
            Institutional Partner / County / Nutrition Brand
          </label>
          <input
            type="text"
            required
            value={sponsorName}
            onChange={(e) => setSponsorName(e.target.value)}
            className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#1E293B] focus:border-[#0F5132] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { label: "Montessori (5,500)", value: 5500 },
            { label: "Tablet Kit (11,000)", value: 11000 },
            { label: "Full Nest (27,000)", value: 27000 },
          ].map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => setAmountKes(preset.value)}
              className={`font-mono-num rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                amountKes === preset.value
                  ? "border-[#0F5132] bg-[#F0F7F4] text-[#0F5132]"
                  : "border-[#E2E8F0] bg-[#FAF9F6] text-[#475569] hover:text-[#1E293B]"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <button
          type="submit"
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F5132] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B3D26]"
        >
          <Building2 className="h-4 w-4" />
          <span>Commit {formatKes(amountKes)} to {nest.name}</span>
        </button>

        {justPledged && (
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0F5132]">
            <CheckCircle2 className="h-4 w-4" />
            {justPledged}
          </p>
        )}
      </form>

      {pledges.length > 0 && (
        <div className="space-y-1.5 border-t border-[#E2E8F0] pt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
            Recent Capital Commitments
          </p>
          {pledges.slice(0, 3).map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between text-xs text-[#475569]"
            >
              <span className="truncate">{p.sponsor_name}</span>
              <span className="font-mono-num shrink-0 font-semibold text-[#0F5132]">
                {formatKes(p.amount_kes)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
