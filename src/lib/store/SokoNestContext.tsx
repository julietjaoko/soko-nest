"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { buildSwahiliProgressSms } from "../audio";
import { createInitialSeedState } from "../seed";
import {
  Booking,
  ChildLevel,
  MasteryStatus,
  Payment,
  Report,
  RoutineTicks,
  Session,
  SkillArea,
  SokoNestState,
} from "../types";
import {
  evaluateSessionVerification,
  PARENT_DAILY_FEE_KES,
  PARENT_WEEKLY_PASS_KES,
} from "../verification";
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
  booking: Booking;
  session: Session;
  payment: Payment;
}

export interface CheckActionResult {
  ok: boolean;
  error?: string;
  verified?: boolean;
  earlyMedicalPickup?: boolean;
  reason?: string;
}

interface SokoNestContextValue {
  state: SokoNestState;
  hydrated: boolean;
  syncMode: SyncMode;
  isOnline: boolean;
  bookSlotAndPay: (
    parentId: string,
    childId: string,
    plan?: "daily" | "weekly"
  ) => BookResult;
  sendLatestReportSms: (parentId: string, childId: string) => void;
  checkInPaidBooking: (sessionId: string) => CheckActionResult;
  checkOutWithOtp: (
    sessionId: string,
    enteredOtp: string,
    options?: { earlyMedicalPickup?: boolean }
  ) => CheckActionResult;
  checkOutWithOverride: (
    sessionId: string,
    nationalIdLast4: string,
    secretWord: string,
    reason?: string,
    options?: { earlyMedicalPickup?: boolean }
  ) => CheckActionResult;
  toggleRoutineTick: (sessionId: string, key: keyof RoutineTicks) => void;
  logMilestone: (
    childId: string,
    sessionId: string,
    skillArea: SkillArea,
    status: MasteryStatus
  ) => Report | null;
  approveLevelUp: (childId: string) => void;
  sponsorNest: (nestId: string, sponsorName: string, amountKes: number) => void;
  setDemoFastForward4h: (enabled: boolean) => void;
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
    (parentId: string, childId: string, plan: "daily" | "weekly" = "daily"): BookResult => {
      const now = new Date().toISOString();
      const today = now.slice(0, 10);
      const nestId = state.nests[0]?.id ?? "nest-wakulima-01";
      const bookingId = `bk-${Date.now().toString(36)}`;
      const otpCode = generateOtp();
      const mpesaRef = generateMpesaRef();
      const feeKes = plan === "weekly" ? PARENT_WEEKLY_PASS_KES : PARENT_DAILY_FEE_KES;

      const child = state.children.find((c) => c.id === childId);

      const newBooking: Booking = {
        id: bookingId,
        child_id: childId,
        parent_id: parentId,
        date: today,
        fee_kes: feeKes,
        plan,
        payment_status: "paid",
        pickup_otp: otpCode,
      };

      const newPayment: Payment = {
        id: `pay-${Date.now().toString(36)}`,
        booking_id: bookingId,
        nest_id: nestId,
        amount_kes: feeKes,
        method: "M-Pesa Buy Goods Till - KES 0 fee",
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
        early_medical_pickup: false,
        verified: false,
        routine: {
          arrival: false,
          porridge: false,
          play: false,
          rest: false,
          pickup: false,
        },
        security_log: [],
      };

      const planLabel = plan === "weekly" ? "Weekly Pass (KES 500)" : "Daily Slot (KES 100)";

      commit((prev) => ({
        ...prev,
        bookings: [
          newBooking,
          ...prev.bookings.filter((b) => !(b.child_id === childId && b.date === today)),
        ],
        payments: [newPayment, ...prev.payments],
        sessions: [
          newSession,
          ...prev.sessions.filter(
            (s) => !(s.child_id === childId && s.date === today && !s.check_out_time)
          ),
        ],
        sms_inbox: [
          {
            id: `sms-otp-${Date.now().toString(36)}`,
            parent_id: parentId,
            sender_label: "SOKO NEST",
            kind: "OTP",
            text: `Lipa na M-Pesa Buy Goods (Till — KES 0 fee) ${planLabel} confirmed (${mpesaRef}) for ${
              child?.name ?? "child"
            }. Drop off with caregiver (1-tap check-in). Keep secret Pickup OTP ${otpCode} private until evening pickup.`,
            otp_highlight: otpCode,
            mpesa_ref: mpesaRef,
            timestamp: now,
          },
          ...prev.sms_inbox,
        ],
      }));

      return { booking: newBooking, session: newSession, payment: newPayment };
    },
    [commit, state.children, state.nests]
  );

  // Triggered when parent selects USSD Option 3 ("Today's SMS Report")
  const sendLatestReportSms = useCallback(
    (parentId: string, childId: string) => {
      const child = state.children.find((c) => c.id === childId);
      const latestReport = state.reports.find((r) => r.child_id === childId);
      const now = new Date().toISOString();

      const smsBody =
        latestReport?.sms_text_sw ??
        `Soko Nest: ${child?.name ?? "Mtoto"} yuko salama Wakulima Market Nest leo.`;

      commit((prev) => ({
        ...prev,
        sms_inbox: [
          {
            id: `sms-ussd-rep-${Date.now().toString(36)}`,
            parent_id: parentId,
            sender_label: "SOKO NEST SMS",
            kind: "PROGRESS_SMS",
            text: smsBody,
            report_id: latestReport?.id,
            timestamp: now,
          },
          ...prev.sms_inbox,
        ],
      }));
    },
    [commit, state.children, state.reports]
  );

  // 1-Tap Drop-Off Check-In: caregiver NEVER sees or asks for the secret Pickup OTP
  const checkInPaidBooking = useCallback(
    (sessionId: string): CheckActionResult => {
      const target = state.sessions.find((s) => s.id === sessionId);
      if (!target) return { ok: false, error: "Session not found." };

      const booking = state.bookings.find((b) => b.id === target.booking_id);
      const payment = state.payments.find((p) => p.booking_id === target.booking_id);
      if (booking?.payment_status !== "paid" && payment?.status !== "simulated_paid") {
        return { ok: false, error: "Lipa na M-Pesa Buy Goods fee has not cleared yet." };
      }

      const now = new Date().toISOString();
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
        sms_inbox: child
          ? [
              {
                id: `sms-ci-${Date.now().toString(36)}`,
                parent_id: child.parent_id,
                sender_label: "SOKO NEST",
                kind: "INFO",
                text: `${child.name} checked in safely at Wakulima Market Nest. Keep your secret Pickup OTP private until pickup.`,
                timestamp: now,
              },
              ...prev.sms_inbox,
            ]
          : prev.sms_inbox,
      }));

      return { ok: true };
    },
    [commit, state.bookings, state.children, state.payments, state.sessions]
  );

  // Secret Pickup OTP Check-Out (supports optional Early Medical Pickup)
  const checkOutWithOtp = useCallback(
    (
      sessionId: string,
      enteredOtp: string,
      options?: { earlyMedicalPickup?: boolean }
    ): CheckActionResult => {
      const target = state.sessions.find((s) => s.id === sessionId);
      if (!target) return { ok: false, error: "Session not found." };

      const booking = state.bookings.find((b) => b.id === target.booking_id);
      const expectedOtp = booking?.pickup_otp ?? target.otp_code;
      const child = state.children.find((c) => c.id === target.child_id);
      const normalized = enteredOtp.trim();
      const now = new Date().toISOString();
      const earlyMedicalPickup = Boolean(options?.earlyMedicalPickup);

      if (normalized !== expectedOtp) {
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
                      note: "Unauthorized pickup attempt blocked — mismatched secret Pickup OTP.",
                    },
                    ...s.security_log,
                  ],
                }
              : s
          ),
          sms_inbox: child
            ? [
                {
                  id: `sms-alert-${Date.now().toString(36)}`,
                  parent_id: child.parent_id,
                  sender_label: "SOKO NEST ALERT",
                  kind: "SECURITY_ALERT",
                  text: `SECURITY ALERT: Wrong Pickup OTP (${
                    normalized || "----"
                  }) entered at Wakulima Market Nest for ${
                    child.name
                  }. Release was BLOCKED. Call hub immediately if this was not you.`,
                  timestamp: now,
                },
                ...prev.sms_inbox,
              ]
            : prev.sms_inbox,
        }));
        return {
          ok: false,
          error:
            "SECURITY ALERT: Wrong Pickup OTP. Release blocked and SMS security alert sent to mother.",
        };
      }

      const payment = state.payments.find((p) => p.booking_id === target.booking_id);
      const candidate: Session = {
        ...target,
        check_out_time: now,
        early_medical_pickup: earlyMedicalPickup,
        routine: { ...target.routine, pickup: true },
      };
      const evalResult = evaluateSessionVerification(candidate, payment, state.demo_fast_forward_4h);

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
        sms_inbox: child
          ? [
              {
                id: `sms-co-${Date.now().toString(36)}`,
                parent_id: child.parent_id,
                sender_label: "SOKO NEST",
                kind: "INFO",
                text: earlyMedicalPickup
                  ? `${child.name} released immediately via Early Medical Pickup (tagged early_medical_pickup). Wishing your family well.`
                  : `${child.name} picked up safely with your secret Pickup OTP.${
                      evalResult.verified
                        ? " Verified Child-Day recorded on Sponsor Ledger."
                        : ""
                    }`,
                timestamp: now,
              },
              ...prev.sms_inbox,
            ]
          : prev.sms_inbox,
      }));

      return {
        ok: true,
        verified: evalResult.verified,
        earlyMedicalPickup,
        reason: evalResult.reason,
      };
    },
    [commit, state.bookings, state.children, state.demo_fast_forward_4h, state.payments, state.sessions]
  );

  const checkOutWithOverride = useCallback(
    (
      sessionId: string,
      nationalIdLast4: string,
      secretWord: string,
      reason = "Dead phone battery at market pickup",
      options?: { earlyMedicalPickup?: boolean }
    ): CheckActionResult => {
      const target = state.sessions.find((s) => s.id === sessionId);
      if (!target) return { ok: false, error: "Session not found." };
      const child = state.children.find((c) => c.id === target.child_id);
      const parent = state.parents.find((p) => p.id === child?.parent_id);
      if (!child || !parent) return { ok: false, error: "Guardian record missing." };

      const idMatch = nationalIdLast4.trim() === parent.national_id_last4;
      const wordMatch = secretWord.trim().toUpperCase() === parent.secret_word.toUpperCase();
      const now = new Date().toISOString();
      const earlyMedicalPickup = Boolean(options?.earlyMedicalPickup);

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
          sms_inbox: [
            {
              id: `sms-alert-ovr-${Date.now().toString(36)}`,
              parent_id: parent.id,
              sender_label: "SOKO NEST ALERT",
              kind: "SECURITY_ALERT",
              text: `SECURITY ALERT: Failed Dead-Phone Fallback attempt for ${child.name} at Wakulima Market Nest. Child release was BLOCKED.`,
              timestamp: now,
            },
            ...prev.sms_inbox,
          ],
        }));
        return {
          ok: false,
          error:
            "SECURITY ALERT: National ID last 4 digits or verbal secret word did not match. Alert sent to mother.",
        };
      }

      const payment = state.payments.find((p) => p.booking_id === target.booking_id);
      const candidate: Session = {
        ...target,
        check_out_time: now,
        override_used: true,
        override_reason: earlyMedicalPickup ? `${reason} (early_medical_pickup)` : reason,
        early_medical_pickup: earlyMedicalPickup,
        routine: { ...target.routine, pickup: true },
        security_log: [
          {
            id: `ovr-${Date.now().toString(36)}`,
            timestamp: now,
            entered_otp: `ID:**${parent.national_id_last4}`,
            reason: "DEAD_PHONE_OVERRIDE",
            note: `Authenticated Dead-Phone Fallback (${reason}${
              earlyMedicalPickup ? " — early_medical_pickup" : ""
            }).`,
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
        sms_inbox: [
          {
            id: `sms-ovr-${Date.now().toString(36)}`,
            parent_id: parent.id,
            sender_label: "SOKO NEST",
            kind: "INFO",
            text: earlyMedicalPickup
              ? `${child.name} released immediately via Dead-Phone Override & Early Medical Pickup (audit-logged).`
              : `${child.name} released via Dead-Phone Fallback Override (ID + verbal secret word verified and audit-logged).`,
            timestamp: now,
          },
          ...prev.sms_inbox,
        ],
      }));

      return {
        ok: true,
        verified: evalResult.verified,
        earlyMedicalPickup,
        reason: evalResult.reason,
      };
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

      const smsTextSw = buildSwahiliProgressSms({
        childName: child.name,
        skillArea,
        status,
        levelUpSuggested,
        nextLevel,
      });

      const report: Report = {
        id: `rep-${Date.now().toString(36)}`,
        child_id: childId,
        session_id: sessionId,
        date: now.slice(0, 10),
        skill_area: skillArea,
        status,
        sms_text_sw: smsTextSw,
        level_up_suggested: levelUpSuggested,
        created_at: now,
      };

      // Push short Kiswahili progress SMS live into /parent SMS Inbox when Mastered is tapped
      const shouldPushSmsNow = Boolean(parent && status === "Mastered");

      commit((prev) => ({
        ...prev,
        children: prev.children.map((c) =>
          c.id === childId ? { ...c, consecutive_mastered_count: newConsecutive } : c
        ),
        reports: [report, ...prev.reports],
        sms_inbox:
          shouldPushSmsNow && parent
            ? [
                {
                  id: `sms-rep-${Date.now().toString(36)}`,
                  parent_id: parent.id,
                  sender_label: "SOKO NEST SMS",
                  kind: "PROGRESS_SMS",
                  text: smsTextSw,
                  report_id: report.id,
                  timestamp: now,
                },
                ...prev.sms_inbox,
              ]
            : prev.sms_inbox,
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
      sendLatestReportSms,
      checkInPaidBooking,
      checkOutWithOtp,
      checkOutWithOverride,
      toggleRoutineTick,
      logMilestone,
      approveLevelUp,
      sponsorNest,
      setDemoFastForward4h,
      resetDemoData,
    }),
    [
      state,
      hydrated,
      syncMode,
      isOnline,
      bookSlotAndPay,
      sendLatestReportSms,
      checkInPaidBooking,
      checkOutWithOtp,
      checkOutWithOverride,
      toggleRoutineTick,
      logMilestone,
      approveLevelUp,
      sponsorNest,
      setDemoFastForward4h,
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
