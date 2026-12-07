"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, FastForward, RotateCcw, Tablet, Wifi, WifiOff } from "lucide-react";
import { useSokoNest } from "@/lib/store/SokoNestContext";

const NAV_ROUTES = [
  { href: "/tablet", label: "Hub Tablet", icon: Tablet },
  { href: "/sponsor", label: "Sponsor", icon: Building2 },
] as const;

export function DemoSwitcherBar() {
  const pathname = usePathname();
  const { state, isOnline, syncMode, setDemoFastForward4h, resetDemoData } = useSokoNest();
  const [confirmingReset, setConfirmingReset] = useState(false);

  useEffect(() => {
    if (!confirmingReset) return;
    const timer = setTimeout(() => setConfirmingReset(false), 3500);
    return () => clearTimeout(timer);
  }, [confirmingReset]);

  const handleResetClick = () => {
    if (!confirmingReset) {
      setConfirmingReset(true);
      return;
    }
    resetDemoData();
    setConfirmingReset(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white">
      <div className="mx-auto flex h-13 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/tablet" className="flex items-center gap-2.5 shrink-0">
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
            <span className="hidden md:inline-block ml-2 text-[11px] font-medium text-[#64748B]">
              USSD *384*35481#
            </span>
          </div>
        </Link>

        <nav
          aria-label="Workspace switcher"
          className="flex items-center rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] p-0.5"
        >
          {NAV_ROUTES.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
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

        {/* Discreet Eval / Sync Utility Controls (kept outside the caregiver hub canvas) */}
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`hidden lg:inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium ${
              isOnline
                ? "border-[#D1FAE5] bg-[#F0F7F4] text-[#0F5132]"
                : "border-[#FED7AA] bg-[#FDF4F0] text-[#C25934]"
            }`}
          >
            {isOnline ? (
              <>
                <Wifi className="h-3 w-3" />
                <span>{syncMode === "supabase-ready" ? "Supabase Live" : "Local Sync"}</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3" />
                <span>Offline</span>
              </>
            )}
          </span>

          <button
            type="button"
            onClick={() => setDemoFastForward4h(!state.demo_fast_forward_4h)}
            title="Evaluation toggle: simulates >=4h stay at pickup so sponsor subsidy verifies immediately"
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
              state.demo_fast_forward_4h
                ? "border-[#BBF7D0] bg-[#F0F7F4] text-[#0F5132]"
                : "border-[#E2E8F0] bg-[#FAF9F6] text-[#64748B]"
            }`}
          >
            <FastForward className="h-3 w-3" />
            <span className="hidden sm:inline">
              Demo +4h: {state.demo_fast_forward_4h ? "ON" : "OFF"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleResetClick}
            title="Reset demo data (click twice to confirm)"
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
              confirmingReset
                ? "border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C]"
                : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#1E293B]"
            }`}
          >
            <RotateCcw className="h-3 w-3" />
            <span className="hidden sm:inline">
              {confirmingReset ? "Confirm Reset?" : "Reset"}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
