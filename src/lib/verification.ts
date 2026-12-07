import { Payment, Session } from "./types";

export const MIN_VERIFIED_MINUTES = 240; // 4 hours anti-collusion rule
export const PARTNER_SUBSIDY_PER_DAY_KES = 40;
export const PARENT_DAILY_FEE_KES = 100;
export const PLATFORM_FEE_RATE = 0.1;

export interface VerificationResult {
  hasClearedPayment: boolean;
  elapsedMinutes: number;
  meetsDurationRule: boolean;
  verified: boolean;
  sellingHoursUnlocked: number;
  subsidyUnlockedKes: number;
  platformFeeKes: number;
  reason: string;
}

export function evaluateSessionVerification(
  session: Session,
  payment: Payment | undefined,
  demoFastForward4h: boolean
): VerificationResult {
  const hasClearedPayment = payment?.status === "simulated_paid";

  let elapsedMinutes = 0;
  if (session.check_in_time && session.check_out_time) {
    const start = new Date(session.check_in_time).getTime();
    const end = new Date(session.check_out_time).getTime();
    elapsedMinutes = Math.max(0, Math.round((end - start) / 60000));
  }

  const effectiveMinutes =
    session.check_in_time && session.check_out_time && demoFastForward4h
      ? Math.max(elapsedMinutes, 360) // 6h full market shift when demo fast-forward is active
      : elapsedMinutes;

  const meetsDurationRule =
    Boolean(session.check_in_time && session.check_out_time) &&
    effectiveMinutes >= MIN_VERIFIED_MINUTES;

  const verified = hasClearedPayment && meetsDurationRule;
  const sellingHoursUnlocked = verified
    ? Math.min(8, Math.max(4, Math.round((effectiveMinutes / 60) * 10) / 10))
    : 0;

  const subsidyUnlockedKes = verified ? PARTNER_SUBSIDY_PER_DAY_KES : 0;
  const grossTransactionKes = (hasClearedPayment ? PARENT_DAILY_FEE_KES : 0) + subsidyUnlockedKes;
  const platformFeeKes = Math.round(grossTransactionKes * PLATFORM_FEE_RATE);

  let reason = "Awaiting check-in and check-out.";
  if (!hasClearedPayment) {
    reason = "Maternal M-Pesa fee not cleared.";
  } else if (!session.check_in_time) {
    reason = "M-Pesa cleared. Awaiting caregiver 1-tap check-in at hub.";
  } else if (!session.check_out_time) {
    reason = "Child checked in. Awaiting mother's secret Pickup OTP at release.";
  } else if (!meetsDurationRule) {
    reason = `Check-out logged after ${elapsedMinutes} min (minimum 240 min required for sponsor verification).`;
  } else {
    reason = session.override_used
      ? "Verified via M-Pesa + 1-Tap Check-In + Dead-Phone Override audit (>= 4h)."
      : "Verified via M-Pesa + 1-Tap Check-In + Secret Pickup OTP (>= 4h).";
  }

  return {
    hasClearedPayment,
    elapsedMinutes: effectiveMinutes,
    meetsDurationRule,
    verified,
    sellingHoursUnlocked,
    subsidyUnlockedKes,
    platformFeeKes,
    reason,
  };
}
