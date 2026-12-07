"use client";

import React from "react";

export type MarketItemKind =
  | "nyanya"
  | "embe"
  | "ndizi"
  | "parachichi"
  | "chungwa"
  | "kifuniko";

export function MarketArtSvg({
  kind,
  className = "h-14 w-14",
}: {
  kind: MarketItemKind;
  className?: string;
}) {
  if (kind === "nyanya") {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <circle cx="32" cy="36" r="21" fill="#C25934" />
        <ellipse cx="25" cy="30" rx="5" ry="3.5" fill="#DF8462" opacity="0.55" />
        <path
          d="M32 15C29 19 23 20 19 18C23 22 28 23 32 21C36 23 41 22 45 18C41 20 35 19 32 15Z"
          fill="#0F5132"
        />
        <path d="M32 10V18" stroke="#0F5132" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "embe") {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <path
          d="M38 14C24 14 14 25 16 39C18 49 27 54 36 52C46 50 51 40 49 28C48 20 44 14 38 14Z"
          fill="#D97706"
        />
        <path
          d="M28 22C23 26 21 34 23 41"
          stroke="#FDE68A"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.7"
        />
        <path d="M38 14C40 10 45 8 49 10" stroke="#0F5132" strokeWidth="3" strokeLinecap="round" />
        <path d="M38 14C34 11 31 11 29 13" stroke="#0F5132" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "ndizi") {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <path
          d="M15 44C23 50 39 48 48 35C52 28 53 20 50 15C46 25 38 35 23 39C19 40 16 41 15 44Z"
          fill="#CA8A04"
        />
        <path
          d="M19 42C28 44 40 39 47 26"
          stroke="#FEF08A"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.75"
        />
        <path d="M50 15L53 12" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "parachichi") {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <path
          d="M32 10C24 10 18 22 18 36C18 47 24 54 32 54C40 54 46 47 46 36C46 22 40 10 32 10Z"
          fill="#0F5132"
        />
        <path
          d="M32 15C26 15 22 24 22 36C22 44 26 50 32 50C38 50 42 44 42 36C42 24 38 15 32 15Z"
          fill="#A7C957"
        />
        <circle cx="32" cy="39" r="8" fill="#78350F" />
      </svg>
    );
  }

  if (kind === "chungwa") {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <circle cx="32" cy="35" r="20" fill="#EA580C" />
        <circle cx="25" cy="29" r="2" fill="#FDBA74" />
        <circle cx="38" cy="31" r="1.5" fill="#FDBA74" />
        <circle cx="31" cy="43" r="1.8" fill="#FDBA74" />
        <path d="M32 15C34 10 39 9 43 11C41 15 36 16 32 15Z" fill="#0F5132" />
      </svg>
    );
  }

  // kifuniko (bottle cap — classic Kenyan market counting manipulative)
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="21" fill="#0F5132" stroke="#1E293B" strokeWidth="2.5" strokeDasharray="5 3" />
      <circle cx="32" cy="32" r="14" fill="#FAF9F6" stroke="#0F5132" strokeWidth="2" />
      <circle cx="32" cy="32" r="5" fill="#C25934" />
    </svg>
  );
}
