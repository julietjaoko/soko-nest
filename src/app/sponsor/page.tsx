import Link from "next/link";
import { Building2 } from "lucide-react";

export default function SponsorPlaceholderPage() {
  return (
    <div className="mx-auto max-w-xl rounded-xl border border-[#E2E8F0] bg-white p-8">
      <div className="flex items-center gap-3 text-[#0F5132]">
        <Building2 className="h-5 w-5" />
        <h1 className="text-lg font-semibold text-[#1E293B]">Sponsor & County Ledger (/sponsor)</h1>
      </div>
      <p className="mt-2 text-sm text-[#475569]">
        Scheduled for Step 3: Live Verified-Impact KPIs, Audit Ledger, Sponsor a Nest (KES 27,000
        Launch Kit), and Interactive Unit Economics Calculator.
      </p>
      <Link
        href="/parent"
        className="mt-4 inline-flex items-center rounded-lg bg-[#0F5132] px-4 py-2 text-sm font-medium text-white"
      >
        Return to /parent
      </Link>
    </div>
  );
}
