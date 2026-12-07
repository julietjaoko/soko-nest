import Link from "next/link";
import { Tablet } from "lucide-react";

export default function TabletPlaceholderPage() {
  return (
    <div className="mx-auto max-w-xl rounded-xl border border-[#E2E8F0] bg-white p-8">
      <div className="flex items-center gap-3 text-[#0F5132]">
        <Tablet className="h-5 w-5" />
        <h1 className="text-lg font-semibold text-[#1E293B]">Hub Caregiver Tablet (/tablet)</h1>
      </div>
      <p className="mt-2 text-sm text-[#475569]">
        Scheduled for Step 2: Daily Roster, OTP Check-In/Out with Crimson security alert,
        Dead-Phone Fallback Override, 1-Tap Learned Today, and offline Kiswahili games.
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
