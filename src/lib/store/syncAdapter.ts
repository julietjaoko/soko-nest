"use client";

import { createInitialSeedState } from "../seed";
import { SokoNestState } from "../types";

export const STORAGE_KEY = "soko_nest_state_v4";
export const BROADCAST_CHANNEL_NAME = "soko-nest-realtime-sync";

export type SyncMode = "supabase-ready" | "local-broadcast";

export function detectSyncMode(): SyncMode {
  if (
    typeof process !== "undefined" &&
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return "supabase-ready";
  }
  return "local-broadcast";
}

export function loadPersistedState(): SokoNestState {
  if (typeof window === "undefined") {
    return createInitialSeedState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialSeedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as SokoNestState;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !Array.isArray(parsed.children) ||
      !Array.isArray(parsed.bookings) ||
      !Array.isArray(parsed.sms_inbox)
    ) {
      const seed = createInitialSeedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return parsed;
  } catch {
    return createInitialSeedState();
  }
}

export function saveAndBroadcastState(state: SokoNestState, channel: BroadcastChannel | null): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
  if (channel) {
    try {
      channel.postMessage({ type: "STATE_SYNC", payload: state });
    } catch {
      // Ignore closed channel
    }
  }
}
