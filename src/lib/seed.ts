import { buildSwahiliReportCopy } from "./audio";
import { SokoNestState } from "./types";

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

export function createInitialSeedState(): SokoNestState {
  const today = todayIsoDate();

  const initialMercyReport = buildSwahiliReportCopy({
    parentName: "Mercy W.",
    childName: "Amina",
    skillArea: "Counting",
    status: "Developing",
    levelUpSuggested: false,
  });

  const barakaReport = buildSwahiliReportCopy({
    parentName: "Grace M.",
    childName: "Baraka",
    skillArea: "Letter Sounds",
    status: "Emerging",
    levelUpSuggested: false,
  });

  const jumaReport = buildSwahiliReportCopy({
    parentName: "Esther N.",
    childName: "Juma",
    skillArea: "Counting",
    status: "Mastered",
    levelUpSuggested: true,
    nextLevel: "Bloom",
  });

  return {
    version: 3,
    updated_at: new Date().toISOString(),
    demo_fast_forward_4h: true,
    historical_verified_child_days: 18,
    historical_selling_hours: 108,
    nests: [
      {
        id: "nest-wakulima-01",
        name: "Wakulima Market Nest",
        location: "Nairobi CBD — Wakulima Annex",
        capacity: 20,
        active_caregivers: 2,
        sponsored_capex_kes: 16000,
      },
    ],
    parents: [
      {
        id: "parent-mercy",
        name: "Mercy W.",
        phone: "+254 712 000 412",
        secret_word: "NYANYA",
        national_id_last4: "4821",
        occupation: "Tomato Trader, Stall B-14",
      },
      {
        id: "parent-grace",
        name: "Grace M.",
        phone: "+254 720 000 189",
        secret_word: "EMBE",
        national_id_last4: "7310",
        occupation: "Fruit Vendor, Gate 2",
      },
      {
        id: "parent-faith",
        name: "Faith K.",
        phone: "+254 798 000 654",
        secret_word: "CHAI",
        national_id_last4: "2905",
        occupation: "Cereals Trader, Row 4",
      },
      {
        id: "parent-esther",
        name: "Esther N.",
        phone: "+254 701 000 833",
        secret_word: "SUKARI",
        national_id_last4: "6142",
        occupation: "Greens Vendor, Stall A-07",
      },
    ],
    children: [
      {
        id: "child-amina",
        name: "Amina",
        age: 4,
        level: "Sprout",
        parent_id: "parent-mercy",
        consecutive_mastered_count: 2, // Next Mastered tap hits 3 -> triggers level-up suggestion
      },
      {
        id: "child-baraka",
        name: "Baraka",
        age: 2,
        level: "Seed",
        parent_id: "parent-grace",
        consecutive_mastered_count: 1,
      },
      {
        id: "child-zuri",
        name: "Zuri",
        age: 5,
        level: "Bloom",
        parent_id: "parent-faith",
        consecutive_mastered_count: 2,
      },
      {
        id: "child-juma",
        name: "Juma",
        age: 3,
        level: "Sprout",
        parent_id: "parent-esther",
        consecutive_mastered_count: 3,
      },
    ],
    bookings: [
      {
        id: "bk-baraka-01",
        child_id: "child-baraka",
        parent_id: "parent-grace",
        date: today,
        fee_kes: 100,
        payment_status: "paid",
        pickup_otp: "3194",
      },
      {
        id: "bk-zuri-01",
        child_id: "child-zuri",
        parent_id: "parent-faith",
        date: today,
        fee_kes: 100,
        payment_status: "paid",
        pickup_otp: "7042",
      },
      {
        id: "bk-juma-01",
        child_id: "child-juma",
        parent_id: "parent-esther",
        date: today,
        fee_kes: 100,
        payment_status: "paid",
        pickup_otp: "5816",
      },
    ],
    sessions: [
      {
        id: "sess-baraka-today",
        booking_id: "bk-baraka-01",
        nest_id: "nest-wakulima-01",
        child_id: "child-baraka",
        date: today,
        otp_code: "3194",
        check_in_time: hoursAgoIso(3.2),
        check_out_time: null,
        override_used: false,
        override_reason: null,
        verified: false,
        routine: {
          arrival: true,
          porridge: true,
          play: true,
          rest: false,
          pickup: false,
        },
        security_log: [],
      },
      {
        id: "sess-zuri-today",
        booking_id: "bk-zuri-01",
        nest_id: "nest-wakulima-01",
        child_id: "child-zuri",
        date: today,
        otp_code: "7042",
        check_in_time: hoursAgoIso(4.5),
        check_out_time: null,
        override_used: false,
        override_reason: null,
        verified: false,
        routine: {
          arrival: true,
          porridge: true,
          play: true,
          rest: true,
          pickup: false,
        },
        security_log: [],
      },
      {
        id: "sess-juma-today",
        booking_id: "bk-juma-01",
        nest_id: "nest-wakulima-01",
        child_id: "child-juma",
        date: today,
        otp_code: "5816",
        check_in_time: hoursAgoIso(6.5),
        check_out_time: hoursAgoIso(0.5),
        override_used: false,
        override_reason: null,
        verified: true,
        routine: {
          arrival: true,
          porridge: true,
          play: true,
          rest: true,
          pickup: true,
        },
        security_log: [],
      },
    ],
    reports: [
      {
        id: "rep-amina-prev",
        child_id: "child-amina",
        session_id: "sess-amina-prev",
        date: today,
        skill_area: "Counting",
        status: "Developing",
        voice_file_url: "/audio/report-developing.mp3",
        swahili_transcript: initialMercyReport.swahili,
        english_translation: initialMercyReport.english,
        level_up_suggested: false,
        created_at: hoursAgoIso(24),
      },
      {
        id: "rep-baraka-today",
        child_id: "child-baraka",
        session_id: "sess-baraka-today",
        date: today,
        skill_area: "Letter Sounds",
        status: "Emerging",
        voice_file_url: "/audio/report-emerging.mp3",
        swahili_transcript: barakaReport.swahili,
        english_translation: barakaReport.english,
        level_up_suggested: false,
        created_at: hoursAgoIso(1.2),
      },
      {
        id: "rep-juma-today",
        child_id: "child-juma",
        session_id: "sess-juma-today",
        date: today,
        skill_area: "Counting",
        status: "Mastered",
        voice_file_url: "/audio/report-mastered.mp3",
        swahili_transcript: jumaReport.swahili,
        english_translation: jumaReport.english,
        level_up_suggested: true,
        created_at: hoursAgoIso(1.8),
      },
    ],
    payments: [
      {
        id: "pay-baraka-01",
        booking_id: "bk-baraka-01",
        nest_id: "nest-wakulima-01",
        amount_kes: 100,
        method: "M-Pesa STK",
        status: "simulated_paid",
        mpesa_ref: "SOK4B91M2K",
        timestamp: hoursAgoIso(3.5),
      },
      {
        id: "pay-zuri-01",
        booking_id: "bk-zuri-01",
        nest_id: "nest-wakulima-01",
        amount_kes: 100,
        method: "M-Pesa STK",
        status: "simulated_paid",
        mpesa_ref: "SOK7Z20P8N",
        timestamp: hoursAgoIso(4.8),
      },
      {
        id: "pay-juma-01",
        booking_id: "bk-juma-01",
        nest_id: "nest-wakulima-01",
        amount_kes: 100,
        method: "M-Pesa STK",
        status: "simulated_paid",
        mpesa_ref: "SOK9J55Q3T",
        timestamp: hoursAgoIso(6.7),
      },
    ],
    sms_inbox: [
      {
        id: "sms-welcome-mercy",
        parent_id: "parent-mercy",
        sender_label: "SOKO NEST",
        kind: "INFO",
        text: "Karibu Soko Nest Wakulima. Dial *384*254# on your phone to book Amina's slot (KES 100 via M-Pesa). Your secret Pickup OTP will arrive here by SMS.",
        timestamp: hoursAgoIso(2),
      },
    ],
    sponsor_pledges: [
      {
        id: "pledge-seed-01",
        nest_id: "nest-wakulima-01",
        sponsor_name: "Nairobi County ECD Innovation Fund",
        amount_kes: 16000,
        timestamp: hoursAgoIso(48),
      },
    ],
  };
}
