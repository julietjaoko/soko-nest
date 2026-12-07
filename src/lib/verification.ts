import { Payment, Session } from "./types";

export const MIN_VERIFIED_MINUTES = 240; // 4 hours anti-collusion rule
export const PARTNER_SUBSIDY_PER_DAY_KES = 40;
export const PARENT_DAILY_FEE_KES = 120;
export const PARENT_WEEKLY_PASS_KES = 500;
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

  // Early medical pickup releases the child immediately, but does NOT unlock the KES 40 partner subsidy
  const effectiveMinutes =
    session.check_in_time &&
    session.check_out_time &&
    !session.early_medical_pickup &&
    demoFastForward4h
      ? Math.max(elapsedMinutes, 360)
      : elapsedMinutes;

  const meetsDurationRule =
    !session.early_medical_pickup &&
    Boolean(session.check_in_time && session.check_out_time) &&
    effectiveMinutes >= MIN_VERIFIED_MINUTES;

  const verified = hasClearedPayment && meetsDurationRule;
  const sellingHoursUnlocked = verified
    ? Math.min(8, Math.max(4, Math.round((effectiveMinutes / 60) * 10) / 10))
    : 0;

  const subsidyUnlockedKes = verified ? PARTNER_SUBSIDY_PER_DAY_KES : 0;
  const grossTransactionKes = (hasClearedPayment ? PARENT_DAILY_FEE_KES : 0) + subsidyUnlockedKes;
  const platformFeeKes = Math.round(grossTransactionKes * PLATFORM_FEE_RATE);

  let reason = "Awaiting check-in and pickup.";
  if (!hasClearedPayment) {
    reason = "Maternal M-Pesa Buy Goods (Till) fee not cleared.";
  } else if (!session.check_in_time) {
    reason = "Lipa na M-Pesa Till cleared. Awaiting caregiver 1-tap check-in.";
  } else if (!session.check_out_time) {
    reason = "Child checked in. Awaiting mother's secret Pickup OTP at release.";
  } else if (session.early_medical_pickup) {
    reason =
      "Early Medical Pickup logged — child released immediately. KES 40 partner subsidy not claimed (<4h rule).";
  } else if (!meetsDurationRule) {
    reason = `Pickup logged after ${elapsedMinutes} min (minimum 240 min required to unlock KES 40 subsidy).`;
  } else {
    reason = session.override_used
      ? "Verified via Lipa na M-Pesa Till + 1-Tap Check-In + Dead-Phone Override audit (>= 4h)."
      : "Verified via Lipa na M-Pesa Till + 1-Tap Check-In + Secret Pickup OTP (>= 4h).";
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
