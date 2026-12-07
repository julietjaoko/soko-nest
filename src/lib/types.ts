export type ChildLevel = "Seed" | "Sprout" | "Bloom";

export type MasteryStatus = "Emerging" | "Developing" | "Mastered";

export type SkillArea = "Counting" | "Letter Sounds" | "Oral Language";

export interface Nest {
  id: string;
  name: string;
  location: string;
  capacity: number;
  active_caregivers: number;
  sponsored_capex_kes: number;
}

export interface Parent {
  id: string;
  name: string;
  phone: string;
  secret_word: string;
  national_id_last4: string;
  occupation: string;
}

export interface Child {
  id: string;
  name: string;
  age: number;
  level: ChildLevel;
  parent_id: string;
  consecutive_mastered_count: number;
}

export interface Booking {
  id: string;
  child_id: string;
  parent_id: string;
  date: string;
  fee_kes: number;
  plan?: "daily" | "weekly";
  payment_status: "pending" | "paid";
  pickup_otp: string;
}

export interface RoutineTicks {
  arrival: boolean;
  porridge: boolean;
  play: boolean;
  rest: boolean;
  pickup: boolean;
}

export interface SecurityAlertEntry {
  id: string;
  timestamp: string;
  entered_otp: string;
  reason: "WRONG_OTP" | "DEAD_PHONE_OVERRIDE";
  note: string;
}

export interface Session {
  id: string;
  booking_id: string;
  nest_id: string;
  child_id: string;
  date: string;
  otp_code: string;
  check_in_time: string | null;
  check_out_time: string | null;
  override_used: boolean;
  override_reason: string | null;
  early_medical_pickup: boolean;
  verified: boolean;
  routine: RoutineTicks;
  security_log: SecurityAlertEntry[];
}

export interface Report {
  id: string;
  child_id: string;
  session_id: string;
  date: string;
  skill_area: SkillArea;
  status: MasteryStatus;
  sms_text_sw: string;
  level_up_suggested: boolean;
  created_at: string;
}

export interface Payment {
  id: string;
  booking_id: string;
  nest_id: string;
  amount_kes: number;
  method: "M-Pesa Buy Goods Till - KES 0 fee";
  status: "simulated_paid";
  mpesa_ref: string;
  timestamp: string;
}

export type SmsKind = "INFO" | "OTP" | "SECURITY_ALERT" | "PROGRESS_SMS";

export interface SmsMessage {
  id: string;
  parent_id: string;
  sender_label: string;
  kind: SmsKind;
  text: string;
  otp_highlight?: string;
  mpesa_ref?: string;
  report_id?: string;
  timestamp: string;
}

export interface SponsorPledge {
  id: string;
  nest_id: string;
  sponsor_name: string;
  amount_kes: number;
  timestamp: string;
}

export interface SokoNestState {
  version: number;
  updated_at: string;
  demo_fast_forward_4h: boolean;
  historical_verified_child_days: number;
  historical_selling_hours: number;
  nests: Nest[];
  parents: Parent[];
  children: Child[];
  bookings: Booking[];
  sessions: Session[];
  reports: Report[];
  payments: Payment[];
  sms_inbox: SmsMessage[];
  sponsor_pledges: SponsorPledge[];
}
