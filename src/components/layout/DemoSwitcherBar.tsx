"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, RotateCcw, Smartphone, Tablet, Wifi, WifiOff } from "lucide-react";
import { useSokoNest } from "@/lib/store/SokoNestContext";

const NAV_ROUTES = [
  { href: "/parent", label: "Parent", sub: "USSD & SMS", icon: Smartphone },
  { href: "/tablet", label: "Hub Tablet", sub: "Caregiver", icon: Tablet },
  { href: "/sponsor", label: "Sponsor", sub: "Impact Ledger", icon: Building2 },
] as const;

export function DemoSwitcherBar() {
  const pathname = usePathname();
  const { isOnline, syncMode, resetDemoData } = useSokoNest();

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white">
      <div className="mx-auto flex h-13 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/parent" className="flex items-center gap-2.5 shrink-0">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0F5132] text-white">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
              <path
                d="M4 14C4 18.4183 7.58172 22 12 22C16.4183 22 20 18.4183 20 14H4Z"
                fill="#FAF9F6"
              />
              <path
                d="M7 12C7 9.23858 9.23858 7 12 7C14.7614 7 17 9.23858 17 12"
                stroke="#C25934"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <div className="leading-tight">
            <span className="text-sm font-semibold tracking-tight text-[#1E293B]">
              Soko Nest
            </span>
            <span className="hidden sm:inline-block ml-2 text-[11px] font-medium text-[#64748B]">
              Wakulima Market Pilot
            </span>
          </div>
        </Link>

        <nav
          aria-label="Demo role switcher"
          className="flex items-center rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] p-0.5"
        >
          {NAV_ROUTES.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 ${
                  active
                    ? "bg-[#0F5132] text-white"
                    : "text-[#475569] hover:text-[#1E293B]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`hidden md:inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium ${
              isOnline
                ? "border-[#D1FAE5] bg-[#F0F7F4] text-[#0F5132]"
                : "border-[#FED7AA] bg-[#FDF4F0] text-[#C25934]"
            }`}
          >
            {isOnline ? (
              <>
                <Wifi className="h-3 w-3" />
                <span>{syncMode === "supabase-ready" ? "Supabase Live" : "Live Tab Sync"}</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3" />
                <span>Offline Ready</span>
              </>
            )}
          </span>

          <button
            type="button"
            onClick={resetDemoData}
            title="Reset prototype state for a fresh 90-second demo"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#475569] transition-colors hover:border-[#CBD5E1] hover:text-[#1E293B]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset Demo</span>
          </button>
        </div>
      </div>
    </header>
  );
}
