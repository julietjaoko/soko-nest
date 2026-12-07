"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { buildSwahiliReportCopy } from "../audio";
import { createInitialSeedState } from "../seed";
import {
  CaregiverApplication,
  ChildLevel,
  MasteryStatus,
  Payment,
  Report,
  RoutineTicks,
  Session,
  SkillArea,
  SokoNestState,
} from "../types";
import { evaluateSessionVerification, PARENT_DAILY_FEE_KES } from "../verification";
import {
  BROADCAST_CHANNEL_NAME,
  detectSyncMode,
  loadPersistedState,
  saveAndBroadcastState,
  STORAGE_KEY,
  SyncMode,
} from "./syncAdapter";

function generateOtp(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function generateMpesaRef(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 7; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SOK${suffix}`;
}

function nextLevelFor(level: ChildLevel): ChildLevel | undefined {
  if (level === "Seed") return "Sprout";
  if (level === "Sprout") return "Bloom";
  return undefined;
}

export interface BookResult {
  session: Session;
  payment: Payment;
}

export interface CheckActionResult {
  ok: boolean;
  error?: string;
  verified?: boolean;
  reason?: string;
}

interface SokoNestContextValue {
  state: SokoNestState;
  hydrated: boolean;
  syncMode: SyncMode;
  isOnline: boolean;
  bookSlotAndPay: (parentId: string, childId: string, channel?: "USSD" | "SMS") => BookResult;
  checkInWithOtp: (sessionId: string, enteredOtp: string) => CheckActionResult;
  checkOutWithOtp: (sessionId: string, enteredOtp: string) => CheckActionResult;
  checkOutWithOverride: (
    sessionId: string,
    nationalIdLast4: string,
    secretWord: string,
    reason?: string
  ) => CheckActionResult;
  toggleRoutineTick: (sessionId: string, key: keyof RoutineTicks) => void;
  logMilestone: (
    childId: string,
    sessionId: string,
    skillArea: SkillArea,
    status: MasteryStatus
  ) => Report | null;
  approveLevelUp: (childId: string) => void;
  saveSautiYaMama: (
    parentId: string,
    audioDataUrl: string | null,
    label: string,
    consentGranted: boolean
  ) => void;
  toggleParentConsent: (parentId: string, granted: boolean) => void;
  submitCaregiverApplication: (
    input: Omit<CaregiverApplication, "id" | "submitted_at">
  ) => CaregiverApplication;
  sponsorNest: (nestId: string, sponsorName: string, amountKes: number) => void;
  setDemoFastForward4h: (enabled: boolean) => void;
  logVoiceReportPlayed: (parentId: string, reportId: string) => void;
  resetDemoData: () => void;
}

const SokoNestContext = createContext<SokoNestContextValue | null>(null);

export function SokoNestProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SokoNestState>(() => createInitialSeedState());
  const [hydrated, setHydrated] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const syncMode = useMemo(() => detectSyncMode(), []);

  useEffect(() => {
    const loaded = loadPersistedState();
    setState(loaded);
    setHydrated(true);
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);

    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channelRef.current = channel;
      channel.onmessage = (event) => {
        if (event.data?.type === "STATE_SYNC" && event.data.payload) {
          setState(event.data.payload as SokoNestState);
        }
      };
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          setState(JSON.parse(event.newValue) as SokoNestState);
        } catch {
          // Ignore invalid JSON
        }
      }
    };
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("storage", handleStorage);
      channel?.close();
      channelRef.current = null;
    };
  }, []);

  const commit = useCallback((updater: (prev: SokoNestState) => SokoNestState) => {
    setState((prev) => {
      const next = {
        ...updater(prev),
        updated_at: new Date().toISOString(),
      };
      saveAndBroadcastState(next, channelRef.current);
      return next;
    });
  }, []);

  const bookSlotAndPay = useCallback(
    (parentId: string, childId: string, channel: "USSD" | "SMS" = "USSD"): BookResult => {
      const now = new Date().toISOString();
      const today = now.slice(0, 10);
      const nestId = state.nests[0]?.id ?? "nest-wakulima-01";
      const bookingId = `bk-${Date.now().toString(36)}`;
      const otpCode = generateOtp();
      const mpesaRef = generateMpesaRef();

      const child = state.children.find((c) => c.id === childId);

      const newPayment: Payment = {
        id: `pay-${Date.now().toString(36)}`,
        booking_id: bookingId,
        nest_id: nestId,
        amount_kes: PARENT_DAILY_FEE_KES,
        method: "M-Pesa STK",
        status: "simulated_paid",
        mpesa_ref: mpesaRef,
        timestamp: now,
      };

      const newSession: Session = {
        id: `sess-${Date.now().toString(36)}`,
        booking_id: bookingId,
        nest_id: nestId,
        child_id: childId,
        date: today,
        otp_code: otpCode,
        check_in_time: null,
        check_out_time: null,
        override_used: false,
        override_reason: null,
        verified: false,
        routine: {
          arrival: false,
          porridge: false,
          games: false,
          rest: false,
          pickup: false,
        },
        security_log: [],
      };

      commit((prev) => ({
        ...prev,
        payments: [newPayment, ...prev.payments],
        sessions: [
          newSession,
          ...prev.sessions.filter(
            (s) => !(s.child_id === childId && s.date === today && !s.check_out_time)
          ),
        ],
        chat_messages: [
          ...prev.chat_messages,
          {
            id: `msg-req-${Date.now().toString(36)}`,
            parent_id: parentId,
            sender: "parent",
            channel,
            text: `Book today's slot for ${child?.name ?? "child"} (KES 100 M-Pesa).`,
            timestamp: now,
          },
          {
            id: `msg-conf-${(Date.now() + 1).toString(36)}`,
            parent_id: parentId,
            sender: "system",
            channel: "SMS",
            text: `Confirmed! M-Pesa KES 100 received (${mpesaRef}). Present Pickup OTP ${otpCode} at Wakulima Market Nest for check-in & check-out.`,
            otp_highlight: otpCode,
            mpesa_ref: mpesaRef,
            timestamp: now,
          },
        ],
      }));

      return { session: newSession, payment: newPayment };
    },
    [commit, state.children, state.nests]
  );

  const checkInWithOtp = useCallback(
    (sessionId: string, enteredOtp: string): CheckActionResult => {
      const target = state.sessions.find((s) => s.id === sessionId);
      if (!target) return { ok: false, error: "Session not found." };

      const normalized = enteredOtp.trim();
      const now = new Date().toISOString();

      if (normalized !== target.otp_code) {
        commit((prev) => ({
          ...prev,
          sessions: prev.sessions.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  security_log: [
                    {
                      id: `sec-${Date.now().toString(36)}`,
                      timestamp: now,
                      entered_otp: normalized || "EMPTY",
                      reason: "WRONG_OTP",
                      note: "Invalid OTP rejected at check-in gate.",
                    },
                    ...s.security_log,
                  ],
                }
              : s
          ),
        }));
        return {
          ok: false,
          error: "SECURITY ALERT: OTP does not match booking. Do not admit or release child.",
        };
      }

      const child = state.children.find((c) => c.id === target.child_id);
      commit((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                check_in_time: now,
                routine: { ...s.routine, arrival: true },
              }
            : s
        ),
        chat_messages: child
          ? [
              ...prev.chat_messages,
              {
                id: `msg-ci-${Date.now().toString(36)}`,
                parent_id: child.parent_id,
                sender: "system",
                channel: "SMS",
                text: `${child.name} safely checked in at Wakulima Market Nest. Keep OTP ${target.otp_code} ready for pickup.`,
                otp_highlight: target.otp_code,
                timestamp: now,
              },
            ]
          : prev.chat_messages,
      }));

      return { ok: true };
    },
    [commit, state.children, state.sessions]
  );

  const checkOutWithOtp = useCallback(
    (sessionId: string, enteredOtp: string): CheckActionResult => {
      const target = state.sessions.find((s) => s.id === sessionId);
      if (!target) return { ok: false, error: "Session not found." };

      const normalized = enteredOtp.trim();
      const now = new Date().toISOString();

      if (normalized !== target.otp_code) {
        commit((prev) => ({
          ...prev,
          sessions: prev.sessions.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  security_log: [
                    {
                      id: `sec-${Date.now().toString(36)}`,
                      timestamp: now,
                      entered_otp: normalized || "EMPTY",
                      reason: "WRONG_OTP",
                      note: "Unauthorized pickup attempt blocked — mismatched OTP.",
                    },
                    ...s.security_log,
                  ],
                }
              : s
          ),
        }));
        return {
          ok: false,
          error: "SECURITY ALERT: Wrong Pickup OTP. Release blocked — verify caregiver identity immediately.",
        };
      }

      const payment = state.payments.find((p) => p.booking_id === target.booking_id);
      const candidate: Session = {
        ...target,
        check_out_time: now,
        routine: { ...target.routine, pickup: true },
      };
      const evalResult = evaluateSessionVerification(candidate, payment, state.demo_fast_forward_4h);
      const child = state.children.find((c) => c.id === target.child_id);

      commit((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId
            ? {
                ...candidate,
                verified: evalResult.verified,
              }
            : s
        ),
        chat_messages: child
          ? [
              ...prev.chat_messages,
              {
                id: `msg-co-${Date.now().toString(36)}`,
                parent_id: child.parent_id,
                sender: "system",
                channel: "SMS",
                text: `${child.name} checked out safely via Pickup OTP. ${
                  evalResult.verified
                    ? "Verified Child-Day recorded on Sponsor Ledger."
                    : "Session closed."
                }`,
                timestamp: now,
              },
            ]
          : prev.chat_messages,
      }));

      return { ok: true, verified: evalResult.verified, reason: evalResult.reason };
    },
    [commit, state.children, state.demo_fast_forward_4h, state.payments, state.sessions]
  );

  const checkOutWithOverride = useCallback(
    (
      sessionId: string,
      nationalIdLast4: string,
      secretWord: string,
      reason = "Dead phone battery at market pickup"
    ): CheckActionResult => {
      const target = state.sessions.find((s) => s.id === sessionId);
      if (!target) return { ok: false, error: "Session not found." };
      const child = state.children.find((c) => c.id === target.child_id);
      const parent = state.parents.find((p) => p.id === child?.parent_id);
      if (!child || !parent) return { ok: false, error: "Guardian record missing." };

      const idMatch = nationalIdLast4.trim() === parent.national_id_last4;
      const wordMatch = secretWord.trim().toUpperCase() === parent.secret_word.toUpperCase();
      const now = new Date().toISOString();

      if (!idMatch || !wordMatch) {
        commit((prev) => ({
          ...prev,
          sessions: prev.sessions.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  security_log: [
                    {
                      id: `sec-${Date.now().toString(36)}`,
                      timestamp: now,
                      entered_otp: `ID:${nationalIdLast4.trim() || "----"}`,
                      reason: "WRONG_OTP",
                      note: "Dead-Phone Fallback credentials failed verification.",
                    },
                    ...s.security_log,
                  ],
                }
              : s
          ),
        }));
        return {
          ok: false,
          error: "SECURITY ALERT: National ID last 4 digits or verbal secret word did not match.",
        };
      }

      const payment = state.payments.find((p) => p.booking_id === target.booking_id);
      const candidate: Session = {
        ...target,
        check_out_time: now,
        override_used: true,
        override_reason: reason,
        routine: { ...target.routine, pickup: true },
        security_log: [
          {
            id: `ovr-${Date.now().toString(36)}`,
            timestamp: now,
            entered_otp: `ID:**${parent.national_id_last4}`,
            reason: "DEAD_PHONE_OVERRIDE",
            note: `Authenticated Dead-Phone Fallback (${reason}).`,
          },
          ...target.security_log,
        ],
      };
      const evalResult = evaluateSessionVerification(candidate, payment, state.demo_fast_forward_4h);

      commit((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId ? { ...candidate, verified: evalResult.verified } : s
        ),
        chat_messages: [
          ...prev.chat_messages,
          {
            id: `msg-ovr-${Date.now().toString(36)}`,
            parent_id: parent.id,
            sender: "system",
            channel: "SMS",
            text: `${child.name} released via Dead-Phone Fallback Override (ID + verbal secret word verified and audit-logged).`,
            timestamp: now,
          },
        ],
      }));

      return { ok: true, verified: evalResult.verified, reason: evalResult.reason };
    },
    [commit, state.children, state.demo_fast_forward_4h, state.parents, state.payments, state.sessions]
  );

  const toggleRoutineTick = useCallback(
    (sessionId: string, key: keyof RoutineTicks) => {
      commit((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                routine: {
                  ...s.routine,
                  [key]: !s.routine[key],
                },
              }
            : s
        ),
      }));
    },
    [commit]
  );

  const logMilestone = useCallback(
    (
      childId: string,
      sessionId: string,
      skillArea: SkillArea,
      status: MasteryStatus
    ): Report | null => {
      const child = state.children.find((c) => c.id === childId);
      if (!child) return null;
      const parent = state.parents.find((p) => p.id === child.parent_id);

      const newConsecutive = status === "Mastered" ? child.consecutive_mastered_count + 1 : 0;
      const nextLevel = nextLevelFor(child.level);
      const levelUpSuggested = newConsecutive >= 3 && Boolean(nextLevel);
      const now = new Date().toISOString();

      const copy = buildSwahiliReportCopy({
        parentName: parent?.name ?? "Mama",
        childName: child.name,
        skillArea,
        status,
        levelUpSuggested,
        nextLevel,
      });

      const voiceFile =
        status === "Mastered"
          ? "/audio/report-mastered.mp3"
          : status === "Developing"
          ? "/audio/report-developing.mp3"
          : "/audio/report-emerging.mp3";

      const report: Report = {
        id: `rep-${Date.now().toString(36)}`,
        child_id: childId,
        session_id: sessionId,
        date: now.slice(0, 10),
        skill_area: skillArea,
        status,
        voice_file_url: voiceFile,
        swahili_transcript: copy.swahili,
        english_translation: copy.english,
        level_up_suggested: levelUpSuggested,
        created_at: now,
      };

      commit((prev) => ({
        ...prev,
        children: prev.children.map((c) =>
          c.id === childId ? { ...c, consecutive_mastered_count: newConsecutive } : c
        ),
        reports: [report, ...prev.reports],
        chat_messages: parent
          ? [
              ...prev.chat_messages,
              {
                id: `msg-rep-${Date.now().toString(36)}`,
                parent_id: parent.id,
                sender: "system",
                channel: "VOICE",
                text: `New Kiswahili Voice Report ready: ${child.name} logged "${status}" in ${skillArea}.${
                  levelUpSuggested ? ` Ready to move up to ${nextLevel}!` : ""
                } Dial *384*254# -> 3 or tap Play Report.`,
                report_id: report.id,
                timestamp: now,
              },
            ]
          : prev.chat_messages,
      }));

      return report;
    },
    [commit, state.children, state.parents]
  );

  const approveLevelUp = useCallback(
    (childId: string) => {
      commit((prev) => ({
        ...prev,
        children: prev.children.map((c) => {
          if (c.id !== childId) return c;
          const promoted = nextLevelFor(c.level);
          if (!promoted) return c;
          return { ...c, level: promoted, consecutive_mastered_count: 0 };
        }),
      }));
    },
    [commit]
  );

  const saveSautiYaMama = useCallback(
    (parentId: string, audioDataUrl: string | null, label: string, consentGranted: boolean) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        parents: prev.parents.map((p) =>
          p.id === parentId
            ? {
                ...p,
                sauti_ya_mama_url: audioDataUrl,
                sauti_ya_mama_label: label,
                consent_granted: consentGranted,
                consent_timestamp: consentGranted ? now : p.consent_timestamp,
              }
            : p
        ),
      }));
    },
    [commit]
  );

  const toggleParentConsent = useCallback(
    (parentId: string, granted: boolean) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        parents: prev.parents.map((p) =>
          p.id === parentId
            ? {
                ...p,
                consent_granted: granted,
                consent_timestamp: granted ? now : null,
              }
            : p
        ),
      }));
    },
    [commit]
  );

  const submitCaregiverApplication = useCallback(
    (input: Omit<CaregiverApplication, "id" | "submitted_at">): CaregiverApplication => {
      const application: CaregiverApplication = {
        ...input,
        id: `cg-${Date.now().toString(36)}`,
        submitted_at: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        caregiver_applications: [application, ...prev.caregiver_applications],
      }));
      return application;
    },
    [commit]
  );

  const sponsorNest = useCallback(
    (nestId: string, sponsorName: string, amountKes: number) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        nests: prev.nests.map((n) =>
          n.id === nestId
            ? { ...n, sponsored_capex_kes: n.sponsored_capex_kes + amountKes }
            : n
        ),
        sponsor_pledges: [
          {
            id: `pledge-${Date.now().toString(36)}`,
            nest_id: nestId,
            sponsor_name: sponsorName,
            amount_kes: amountKes,
            timestamp: now,
          },
          ...prev.sponsor_pledges,
        ],
      }));
    },
    [commit]
  );

  const setDemoFastForward4h = useCallback(
    (enabled: boolean) => {
      commit((prev) => ({
        ...prev,
        demo_fast_forward_4h: enabled,
      }));
    },
    [commit]
  );

  const logVoiceReportPlayed = useCallback(
    (parentId: string, reportId: string) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        chat_messages: [
          ...prev.chat_messages,
          {
            id: `msg-voice-play-${Date.now().toString(36)}`,
            parent_id: parentId,
            sender: "parent",
            channel: "USSD",
            text: "Requested automated Kiswahili Voice Callback via USSD (*384*254# -> 3).",
            report_id: reportId,
            timestamp: now,
          },
        ],
      }));
    },
    [commit]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialSeedState();
    setState(fresh);
    saveAndBroadcastState(fresh, channelRef.current);
  }, []);

  const value = useMemo<SokoNestContextValue>(
    () => ({
      state,
      hydrated,
      syncMode,
      isOnline,
      bookSlotAndPay,
      checkInWithOtp,
      checkOutWithOtp,
      checkOutWithOverride,
      toggleRoutineTick,
      logMilestone,
      approveLevelUp,
      saveSautiYaMama,
      toggleParentConsent,
      submitCaregiverApplication,
      sponsorNest,
      setDemoFastForward4h,
      logVoiceReportPlayed,
      resetDemoData,
    }),
    [
      state,
      hydrated,
      syncMode,
      isOnline,
      bookSlotAndPay,
      checkInWithOtp,
      checkOutWithOtp,
      checkOutWithOverride,
      toggleRoutineTick,
      logMilestone,
      approveLevelUp,
      saveSautiYaMama,
      toggleParentConsent,
      submitCaregiverApplication,
      sponsorNest,
      setDemoFastForward4h,
      logVoiceReportPlayed,
      resetDemoData,
    ]
  );

  return <SokoNestContext.Provider value={value}>{children}</SokoNestContext.Provider>;
}

export function useSokoNest(): SokoNestContextValue {
  const ctx = useContext(SokoNestContext);
  if (!ctx) {
    throw new Error("useSokoNest must be used within SokoNestProvider");
  }
  return ctx;
}
