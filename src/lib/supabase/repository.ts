import { SupabaseClient } from "@supabase/supabase-js";
import { createInitialSeedState } from "../seed";
import {
  Booking,
  Child,
  ChildLevel,
  Nest,
  Parent,
  Payment,
  Report,
  Session,
  SmsMessage,
  SokoNestState,
  SponsorPledge,
} from "../types";
import { PARENT_DAILY_FEE_KES, PARENT_WEEKLY_PASS_KES } from "../verification";

function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}

function generatePickupOtp(): string {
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

export async function ensureSupabaseSeeded(supabase: SupabaseClient): Promise<void> {
  const { count, error } = await supabase
    .from("nests")
    .select("id", { count: "exact", head: true });

  if (error) {
    console.error("[Supabase] Seed check failed:", error.message);
    return;
  }

  if ((count ?? 0) > 0) return;

  const seed = createInitialSeedState();
  await saveFullStateToSupabase(supabase, seed);
}

export async function saveFullStateToSupabase(
  supabase: SupabaseClient,
  state: SokoNestState
): Promise<void> {
  const ops: PromiseLike<unknown>[] = [];

  if (state.nests.length > 0) {
    ops.push(supabase.from("nests").upsert(state.nests, { onConflict: "id" }));
  }
  if (state.parents.length > 0) {
    ops.push(supabase.from("parents").upsert(state.parents, { onConflict: "id" }));
  }
  if (state.children.length > 0) {
    ops.push(supabase.from("children").upsert(state.children, { onConflict: "id" }));
  }

  // Upsert parent-level tables first to satisfy foreign keys
  await Promise.all(ops);

  const dependentOps: PromiseLike<unknown>[] = [];
  if (state.bookings.length > 0) {
    dependentOps.push(supabase.from("bookings").upsert(state.bookings, { onConflict: "id" }));
  }
  if (state.payments.length > 0) {
    dependentOps.push(supabase.from("payments").upsert(state.payments, { onConflict: "id" }));
  }
  if (state.sessions.length > 0) {
    dependentOps.push(supabase.from("sessions").upsert(state.sessions, { onConflict: "id" }));
  }
  if (state.reports.length > 0) {
    dependentOps.push(supabase.from("reports").upsert(state.reports, { onConflict: "id" }));
  }
  if (state.sms_inbox.length > 0) {
    dependentOps.push(supabase.from("sms_inbox").upsert(state.sms_inbox, { onConflict: "id" }));
  }
  if (state.sponsor_pledges.length > 0) {
    dependentOps.push(
      supabase.from("sponsor_pledges").upsert(state.sponsor_pledges, { onConflict: "id" })
    );
  }
  dependentOps.push(
    supabase.from("app_settings").upsert(
      [
        {
          key: "runtime_meta",
          value: {
            version: state.version,
            updated_at: state.updated_at,
            demo_fast_forward_4h: state.demo_fast_forward_4h,
            historical_verified_child_days: state.historical_verified_child_days,
            historical_selling_hours: state.historical_selling_hours,
          },
          updated_at: new Date().toISOString(),
        },
      ],
      { onConflict: "key" }
    )
  );

  await Promise.all(dependentOps);
}

export async function resetSupabaseToSeed(supabase: SupabaseClient): Promise<SokoNestState> {
  // Delete child rows first to respect foreign keys cleanly
  await Promise.all([
    supabase.from("sms_inbox").delete().neq("id", ""),
    supabase.from("reports").delete().neq("id", ""),
    supabase.from("sessions").delete().neq("id", ""),
    supabase.from("payments").delete().neq("id", ""),
    supabase.from("sponsor_pledges").delete().neq("id", ""),
  ]);
  await supabase.from("bookings").delete().neq("id", "");
  await supabase.from("children").delete().neq("id", "");
  await supabase.from("parents").delete().neq("id", "");
  await supabase.from("nests").delete().neq("id", "");

  const fresh = createInitialSeedState();
  await saveFullStateToSupabase(supabase, fresh);
  return fresh;
}

export async function fetchFullStateFromSupabase(
  supabase: SupabaseClient
): Promise<SokoNestState | null> {
  await ensureSupabaseSeeded(supabase);

  const [
    nestsRes,
    parentsRes,
    childrenRes,
    bookingsRes,
    sessionsRes,
    reportsRes,
    paymentsRes,
    smsRes,
    pledgesRes,
    metaRes,
  ] = await Promise.all([
    supabase.from("nests").select("*"),
    supabase.from("parents").select("*"),
    supabase.from("children").select("*"),
    supabase.from("bookings").select("*").order("created_at", { ascending: false }),
    supabase.from("sessions").select("*").order("created_at", { ascending: false }),
    supabase.from("reports").select("*").order("created_at", { ascending: false }),
    supabase.from("payments").select("*").order("timestamp", { ascending: false }),
    supabase.from("sms_inbox").select("*").order("timestamp", { ascending: false }).limit(80),
    supabase.from("sponsor_pledges").select("*").order("timestamp", { ascending: false }),
    supabase.from("app_settings").select("*").eq("key", "runtime_meta").maybeSingle(),
  ]);

  if (nestsRes.error || parentsRes.error || childrenRes.error) {
    console.error(
      "[Supabase] Fetch state failed:",
      nestsRes.error?.message || parentsRes.error?.message || childrenRes.error?.message
    );
    return null;
  }

  const meta = (metaRes.data?.value ?? {}) as Partial<{
    version: number;
    updated_at: string;
    demo_fast_forward_4h: boolean;
    historical_verified_child_days: number;
    historical_selling_hours: number;
  }>;

  return {
    version: meta.version ?? 4,
    updated_at: meta.updated_at ?? new Date().toISOString(),
    demo_fast_forward_4h: meta.demo_fast_forward_4h ?? true,
    historical_verified_child_days: meta.historical_verified_child_days ?? 18,
    historical_selling_hours: meta.historical_selling_hours ?? 108,
    nests: (nestsRes.data ?? []) as Nest[],
    parents: (parentsRes.data ?? []) as Parent[],
    children: (childrenRes.data ?? []) as Child[],
    bookings: (bookingsRes.data ?? []) as Booking[],
    sessions: (sessionsRes.data ?? []) as Session[],
    reports: (reportsRes.data ?? []) as Report[],
    payments: (paymentsRes.data ?? []) as Payment[],
    sms_inbox: (smsRes.data ?? []) as SmsMessage[],
    sponsor_pledges: (pledgesRes.data ?? []) as SponsorPledge[],
  };
}

export async function findRegisteredTrader(
  supabase: SupabaseClient,
  phoneNumber: string
): Promise<{ parent: Parent; child: Child; nestId: string } | null> {
  await ensureSupabaseSeeded(supabase);

  const [parentsRes, childrenRes, nestsRes] = await Promise.all([
    supabase.from("parents").select("*"),
    supabase.from("children").select("*"),
    supabase.from("nests").select("id").limit(1),
  ]);

  const nestId = nestsRes.data?.[0]?.id ?? "nest-wakulima-01";
  const parents = (parentsRes.data ?? []) as Parent[];
  const children = (childrenRes.data ?? []) as Child[];

  const incomingDigits = normalizePhoneDigits(phoneNumber);
  const incomingLast9 = incomingDigits.slice(-9);

  const parent = parents.find((p) => {
    const pDigits = normalizePhoneDigits(p.phone);
    return (
      pDigits === incomingDigits ||
      (incomingLast9.length === 9 && pDigits.endsWith(incomingLast9))
    );
  });

  if (!parent) return null;
  const child = children.find((c) => c.parent_id === parent.id);
  if (!child) return null;

  return { parent, child, nestId };
}

export async function registerTraderViaUssd(
  supabase: SupabaseClient,
  params: {
    phoneNumber: string;
    motherName: string;
    childName: string;
    level: ChildLevel;
    nationalIdLast4: string;
    secretWord: string;
  }
): Promise<{ parent: Parent; child: Child }> {
  await ensureSupabaseSeeded(supabase);

  const digits = normalizePhoneDigits(params.phoneNumber);
  const suffix = digits.slice(-6) || Date.now().toString(36);
  const parentId = `parent-ussd-${suffix}`;
  const childId = `child-ussd-${suffix}`;
  const age = params.level === "Seed" ? 2 : params.level === "Sprout" ? 4 : 5;

  const parent: Parent = {
    id: parentId,
    name: params.motherName.trim().slice(0, 40),
    phone: params.phoneNumber.trim(),
    secret_word: params.secretWord.trim().toUpperCase().slice(0, 20),
    national_id_last4: params.nationalIdLast4.trim().slice(-4),
    occupation: "Wakulima Market Trader (USSD)",
  };

  const child: Child = {
    id: childId,
    name: params.childName.trim().slice(0, 30),
    age,
    level: params.level,
    parent_id: parentId,
    consecutive_mastered_count: 0,
  };

  const { error: parentErr } = await supabase
    .from("parents")
    .upsert(parent, { onConflict: "id" });
  if (parentErr) {
    throw new Error(`Parent insert failed: ${parentErr.message}`);
  }

  const { error: childErr } = await supabase
    .from("children")
    .upsert(child, { onConflict: "id" });
  if (childErr) {
    throw new Error(`Child insert failed: ${childErr.message}`);
  }

  return { parent, child };
}

export async function updateParentSecretWordInSupabase(
  supabase: SupabaseClient,
  parentId: string,
  newSecretWord: string
): Promise<void> {
  const cleaned = newSecretWord.trim().toUpperCase().slice(0, 20);
  const { error } = await supabase
    .from("parents")
    .update({ secret_word: cleaned })
    .eq("id", parentId);

  if (error) {
    throw new Error(`Secret word update failed: ${error.message}`);
  }
}

// Finds an existing trader or falls back cleanly
async function resolveOrCreateTrader(
  supabase: SupabaseClient,
  phoneNumber: string
): Promise<{ parent: Parent; child: Child; nestId: string }> {
  const existing = await findRegisteredTrader(supabase, phoneNumber);
  if (existing) return existing;

  const digits = normalizePhoneDigits(phoneNumber);
  const suffix = digits.slice(-4) || "0001";
  const created = await registerTraderViaUssd(supabase, {
    phoneNumber: phoneNumber || `+25470000${suffix}`,
    motherName: `Trader ${suffix}`,
    childName: `Child-${suffix}`,
    level: "Sprout",
    nationalIdLast4: suffix,
    secretWord: "NYANYA",
  });
  return { ...created, nestId: "nest-wakulima-01" };
}

export async function createUssdBookingInSupabase(
  supabase: SupabaseClient,
  params: { phoneNumber: string; plan: "daily" | "weekly" }
): Promise<{
  parent: Parent;
  child: Child;
  booking: Booking;
  payment: Payment;
  session: Session;
}> {
  const { parent, child, nestId } = await resolveOrCreateTrader(supabase, params.phoneNumber);
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const bookingId = `bk-ussd-${Date.now().toString(36)}`;
  const otpCode = generatePickupOtp();
  const mpesaRef = generateMpesaRef();
  const feeKes = params.plan === "weekly" ? PARENT_WEEKLY_PASS_KES : PARENT_DAILY_FEE_KES;

  const booking: Booking = {
    id: bookingId,
    child_id: child.id,
    parent_id: parent.id,
    date: today,
    fee_kes: feeKes,
    plan: params.plan,
    payment_status: "paid",
    pickup_otp: otpCode,
  };

  const payment: Payment = {
    id: `pay-ussd-${Date.now().toString(36)}`,
    booking_id: bookingId,
    nest_id: nestId,
    amount_kes: feeKes,
    method: "M-Pesa Buy Goods Till - KES 0 fee",
    status: "simulated_paid",
    mpesa_ref: mpesaRef,
    timestamp: now,
  };

  const session: Session = {
    id: `sess-ussd-${Date.now().toString(36)}`,
    booking_id: bookingId,
    nest_id: nestId,
    child_id: child.id,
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

  const planLabel = params.plan === "weekly" ? "Weekly Pass (KES 500)" : "Daily Slot (KES 120)";
  const smsEntry: SmsMessage = {
    id: `sms-ussd-${Date.now().toString(36)}`,
    parent_id: parent.id,
    sender_label: "SOKO NEST",
    kind: "OTP",
    text: `Lipa na M-Pesa Buy Goods (Till — KES 0 fee) ${planLabel} confirmed (${mpesaRef}) for ${child.name}. Drop off with caregiver (1-tap check-in). Keep secret Pickup OTP ${otpCode} private until evening pickup.`,
    otp_highlight: otpCode,
    mpesa_ref: mpesaRef,
    timestamp: now,
  };

  // Replace any un-checked-out booking for today so the latest USSD booking is active on /tablet
  await supabase
    .from("sessions")
    .delete()
    .eq("child_id", child.id)
    .eq("date", today)
    .is("check_out_time", null);

  await supabase.from("bookings").insert(booking);
  await Promise.all([
    supabase.from("payments").insert(payment),
    supabase.from("sessions").insert(session),
    supabase.from("sms_inbox").insert(smsEntry),
  ]);

  return { parent, child, booking, payment, session };
}

export async function getUssdBookingStatusFromSupabase(
  supabase: SupabaseClient,
  phoneNumber: string
): Promise<string> {
  const { child } = await resolveOrCreateTrader(supabase, phoneNumber);
  const today = new Date().toISOString().slice(0, 10);

  const { data: session } = await supabase
    .from("sessions")
    .select("*")
    .eq("child_id", child.id)
    .eq("date", today)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!session) {
    return `No active booking for ${child.name} today. Dial *384*35481# and press 1 to book (KES 120).`;
  }

  if (session.check_out_time) {
    return session.verified
      ? `${child.name} was safely picked up today (Verified Child-Day).`
      : `${child.name} was picked up today.`;
  }

  if (session.check_in_time) {
    const time = new Date(session.check_in_time).toLocaleTimeString("en-KE", {
      hour: "2-digit",
      minute: "2-digit",
    });
    return `${child.name} is safely checked in at Wakulima Market Nest (since ${time}). Keep your secret Pickup OTP ready for pickup.`;
  }

  return `${child.name} has a paid slot today (Lipa na M-Pesa Till). Drop off at Wakulima Market Nest for 1-tap caregiver check-in.`;
}
