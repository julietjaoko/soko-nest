export type ChildLevel = "Seed" | "Sprout" | "Bloom";

export type MasteryStatus = "Emerging" | "Developing" | "Mastered";

export type SkillArea = "Soko Count" | "Herufi za Matunda" | "Social Play";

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
  consent_granted: boolean;
  consent_timestamp: string | null;
  sauti_ya_mama_url: string | null;
  sauti_ya_mama_label: string;
}

export interface Child {
  id: string;
  name: string;
  age: number;
  level: ChildLevel;
  parent_id: string;
  consecutive_mastered_count: number;
}

export interface RoutineTicks {
  arrival: boolean;
  porridge: boolean;
  games: boolean;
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
  voice_file_url: string;
  swahili_transcript: string;
  english_translation: string;
  level_up_suggested: boolean;
  created_at: string;
}

export interface Payment {
  id: string;
  booking_id: string;
  nest_id: string;
  amount_kes: number;
  method: "M-Pesa STK";
  status: "simulated_paid";
  mpesa_ref: string;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  parent_id: string;
  sender: "system" | "parent";
  channel: "SMS" | "USSD" | "VOICE";
  text: string;
  otp_highlight?: string;
  mpesa_ref?: string;
  report_id?: string;
  timestamp: string;
}

export interface CaregiverApplication {
  id: string;
  name: string;
  phone: string;
  market_zone: string;
  experience_note: string;
  submitted_at: string;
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
  sessions: Session[];
  reports: Report[];
  payments: Payment[];
  chat_messages: ChatMessage[];
  caregiver_applications: CaregiverApplication[];
  sponsor_pledges: SponsorPledge[];
}
