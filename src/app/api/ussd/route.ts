import { NextRequest, NextResponse } from "next/server";
import { sendAfricasTalkingSms } from "@/lib/africasTalking";
import {
  createUssdBookingInSupabase,
  findRegisteredTrader,
  getUssdBookingStatusFromSupabase,
  registerTraderViaUssd,
  updateParentSecretWordInSupabase,
} from "@/lib/supabase/repository";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { ChildLevel } from "@/lib/types";

export const dynamic = "force-dynamic";

const SERVICE_CODE = "*384*35481#";

interface UssdPayload {
  sessionId: string;
  serviceCode: string;
  phoneNumber: string;
  text: string;
  source: "africas_talking" | "web_simulator";
}

function generatePickupOtp(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function mapAgeChoiceToLevel(choice: string): ChildLevel | null {
  if (choice === "1") return "Seed";
  if (choice === "2") return "Sprout";
  if (choice === "3") return "Bloom";
  return null;
}

async function parseUssdRequest(request: NextRequest): Promise<UssdPayload> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const body = (await request.json().catch(() => ({}))) as Partial<UssdPayload>;
    return {
      sessionId: String(body.sessionId ?? "sim-session"),
      serviceCode: String(body.serviceCode ?? SERVICE_CODE),
      phoneNumber: String(body.phoneNumber ?? "+254712000412"),
      text: String(body.text ?? "").trim(),
      source: body.source === "africas_talking" ? "africas_talking" : "web_simulator",
    };
  }

  // Standard Africa's Talking USSD Sandbox / Live webhook sends application/x-www-form-urlencoded
  const rawBody = await request.text();
  const params = new URLSearchParams(rawBody);
  return {
    sessionId: params.get("sessionId") ?? "at-sandbox-session",
    serviceCode: params.get("serviceCode") ?? SERVICE_CODE,
    phoneNumber: params.get("phoneNumber") ?? "",
    text: (params.get("text") ?? "").trim(),
    source: "africas_talking",
  };
}

export async function GET() {
  const supabase = getSupabaseServerClient();
  const hasAtKey = Boolean(
    process.env.AT_API_KEY?.trim() &&
      process.env.AT_API_KEY.trim() !== "PASTE_YOUR_SANDBOX_API_KEY_HERE"
  );
  return new NextResponse(
    `Soko Nest Africa's Talking USSD Webhook Active (${SERVICE_CODE}). Database: ${
      supabase ? "Supabase configured" : "Local fallback"
    }. SMS API: ${hasAtKey ? "Configured" : "Missing AT_API_KEY"}.`,
    {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    }
  );
}

export async function POST(request: NextRequest) {
  const { sessionId, serviceCode, phoneNumber, text, source } = await parseUssdRequest(request);
  const supabase = getSupabaseServerClient();

  console.log(
    `[USSD] source=${source} code=${serviceCode} session=${sessionId} phone=${phoneNumber} text="${text}" db=${
      supabase ? "supabase" : "local"
    }`
  );

  const normalized = text.trim();
  const parts = normalized === "" ? [] : normalized.split("*").map((p) => p.trim());

  let responseText = "";
  let actionHeader = "NONE";
  let smsSent = false;

  // Check whether this phone number is already registered in Supabase
  const registered =
    supabase && phoneNumber
      ? await findRegisteredTrader(supabase, phoneNumber).catch((err) => {
          console.error("[USSD] Lookup error:", err);
          return null;
        })
      : null;

  // ---------------------------------------------------------------------------
  // FLOW A: FIRST-TIME REGISTRATION (Unregistered Mother dialing *384*35481#)
  // ---------------------------------------------------------------------------
  if (supabase && phoneNumber && !registered) {
    if (parts.length === 0) {
      responseText = [
        "CON Welcome to Soko Nest! First-time setup:",
        "Enter Mother's Name (e.g. Mercy):",
      ].join("\n");
      actionHeader = "REG_MOTHER_NAME";
    } else if (parts.length === 1) {
      const motherName = parts[0];
      if (motherName.length < 2) {
        responseText = `END Please enter a valid name. Dial ${SERVICE_CODE} again.`;
        actionHeader = "REG_INVALID";
      } else {
        responseText = [
          `CON Asante ${motherName}.`,
          "Enter Child's First Name / Alias (no full legal name):",
        ].join("\n");
        actionHeader = "REG_CHILD_NAME";
      }
    } else if (parts.length === 2) {
      const childName = parts[1];
      if (childName.length < 2) {
        responseText = `END Please enter a valid child alias. Dial ${SERVICE_CODE} again.`;
        actionHeader = "REG_INVALID";
      } else {
        responseText = [
          `CON Select ${childName}'s Age Group:`,
          "1. Seed (2-3 yrs)",
          "2. Sprout (3-4 yrs)",
          "3. Bloom (4-5 yrs)",
        ].join("\n");
        actionHeader = "REG_CHILD_LEVEL";
      }
    } else if (parts.length === 3) {
      const level = mapAgeChoiceToLevel(parts[2]);
      if (!level) {
        responseText = `END Invalid age group (choose 1, 2, or 3). Dial ${SERVICE_CODE} again.`;
        actionHeader = "REG_INVALID";
      } else {
        responseText = [
          "CON Dead-Phone Backup Setup:",
          "Enter the last 4 digits of your National ID:",
        ].join("\n");
        actionHeader = "REG_ID_LAST4";
      }
    } else if (parts.length === 4) {
      const idLast4 = parts[3].replace(/\D/g, "");
      if (idLast4.length !== 4) {
        responseText = `END Enter exactly 4 digits for your ID. Dial ${SERVICE_CODE} again.`;
        actionHeader = "REG_INVALID";
      } else {
        responseText = [
          "CON Choose 1 memorable Secret Word for dead-phone pickup",
          "(e.g. NYANYA or your home town):",
        ].join("\n");
        actionHeader = "REG_SECRET_WORD";
      }
    } else if (parts.length >= 5) {
      const motherName = parts[0];
      const childName = parts[1];
      const level = mapAgeChoiceToLevel(parts[2]) ?? "Sprout";
      const idLast4 = parts[3].replace(/\D/g, "").slice(-4);
      const secretWord = parts[4].replace(/[^a-zA-Z0-9]/g, "").toUpperCase();

      if (secretWord.length < 3) {
        responseText = `END Secret word must be at least 3 letters. Dial ${SERVICE_CODE} again.`;
        actionHeader = "REG_INVALID";
      } else {
        try {
          await registerTraderViaUssd(supabase, {
            phoneNumber,
            motherName,
            childName,
            level,
            nationalIdLast4: idLast4,
            secretWord,
          });

          const sms = await sendAfricasTalkingSms(
            phoneNumber,
            `Karibu Soko Nest, ${motherName}! ${childName} (${level}) is registered at Wakulima Nest. Dial ${SERVICE_CODE} anytime to book (KES 100 Lipa na M-Pesa Till).`
          );
          smsSent = sms.sent;
          actionHeader = "REG_COMPLETE";

          responseText = [
            `END Registration complete! Welcome ${motherName} & ${childName} (${level}).`,
            `Dial ${SERVICE_CODE} again to book today's slot (KES 100).`,
          ].join("\n");
        } catch (err) {
          console.error("[USSD] Registration error:", err);
          responseText = `END Registration could not be saved right now. Please dial ${SERVICE_CODE} again.`;
          actionHeader = "REG_ERROR";
        }
      }
    }
  } else {
    // -------------------------------------------------------------------------
    // FLOW B: REGISTERED MOTHER MENU (Book, Pay, Check Status, Change Secret Word)
    // -------------------------------------------------------------------------
    const motherFirst = registered ? registered.parent.name.split(" ")[0] : "Mama";
    const childLabel = registered
      ? `${registered.child.name} - ${registered.child.level}`
      : "Wakulima Nest";

    if (normalized === "") {
      responseText = [
        registered
          ? `CON Welcome back, ${motherFirst} (${childLabel})`
          : "CON Welcome to Soko Nest",
        "1. Book Today (KES 100)",
        "2. Weekly Pass (KES 500)",
        "3. Check Booking Status",
        "4. Change Secret Word",
      ].join("\n");
      actionHeader = "MAIN_MENU";
    } else if (normalized === "1" || normalized === "2") {
      const isWeekly = normalized === "2";
      const amount = isWeekly ? "KES 500 (Weekly Pass)" : "KES 100 (Today)";
      const targetChild = registered?.child.name ?? "Wakulima Nest";
      responseText = [
        "CON Lipa na M-Pesa Till 842910 (KES 0 fee)",
        `Pay ${amount} for ${targetChild}?`,
        "1. Confirm & Pay",
        "2. Cancel",
      ].join("\n");
      actionHeader = isWeekly ? "CONFIRM_WEEKLY" : "CONFIRM_DAILY";
    } else if (normalized === "1*1" || normalized === "2*1") {
      const plan = normalized.startsWith("2") ? "weekly" : "daily";
      const feeLabel = plan === "weekly" ? "KES 500 Weekly Pass" : "KES 100";
      actionHeader = plan === "weekly" ? "BOOK_WEEKLY" : "BOOK_DAILY";

      let otp = generatePickupOtp();
      let bookedChildName = registered?.child.name ?? "your child";

      if (supabase && phoneNumber) {
        try {
          const created = await createUssdBookingInSupabase(supabase, {
            phoneNumber,
            plan,
          });
          otp = created.booking.pickup_otp;
          bookedChildName = created.child.name;
        } catch (err) {
          console.error("[USSD] Supabase booking insert failed:", err);
        }
      }

      if (phoneNumber) {
        const sms = await sendAfricasTalkingSms(
          phoneNumber,
          `Soko Nest: ${feeLabel} Lipa na M-Pesa Till (KES 0 fee) confirmed for ${bookedChildName}. Drop off with caregiver (1-tap check-in). Secret Pickup OTP: ${otp}.`
        );
        smsSent = sms.sent;
      }

      responseText = [
        `END Payment confirmed (${feeLabel}, Lipa na M-Pesa Till - KES 0 fee).`,
        "Your secret Pickup OTP has been sent to your SMS inbox.",
        "Drop off at Wakulima Nest (1-tap check-in, no OTP needed at drop-off).",
      ].join("\n");
    } else if (normalized === "1*2" || normalized === "2*2") {
      responseText = "END Booking cancelled. No payment was made.";
      actionHeader = "CANCELLED";
    } else if (normalized === "3") {
      actionHeader = "CHECK_STATUS";
      if (supabase && phoneNumber) {
        try {
          const statusMsg = await getUssdBookingStatusFromSupabase(supabase, phoneNumber);
          responseText = `END ${statusMsg}`;
        } catch {
          responseText = "END Unable to read booking status right now. Please try again.";
        }
      } else {
        responseText =
          "END Check your SMS inbox for your Wakulima Nest check-in confirmation and secret Pickup OTP.";
      }
    } else if (normalized === "4") {
      responseText = [
        "CON Update Dead-Phone Secret Word",
        "Enter your new memorable 1-word Secret Word (e.g. EMBE):",
      ].join("\n");
      actionHeader = "RESET_SECRET_PROMPT";
    } else if (parts[0] === "4" && parts.length === 2) {
      const newWord = parts[1].replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
      if (newWord.length < 3) {
        responseText = `END Secret word must be at least 3 letters. Dial ${SERVICE_CODE} again.`;
        actionHeader = "RESET_SECRET_INVALID";
      } else if (supabase && registered) {
        try {
          await updateParentSecretWordInSupabase(supabase, registered.parent.id, newWord);
          responseText = [
            "END Your Dead-Phone Secret Word has been updated.",
            "Keep it private in memory for emergency dead-phone pickups.",
          ].join("\n");
          actionHeader = "RESET_SECRET_DONE";
        } catch (err) {
          console.error("[USSD] Secret word update failed:", err);
          responseText = `END Could not update Secret Word right now. Dial ${SERVICE_CODE} again.`;
          actionHeader = "RESET_SECRET_ERROR";
        }
      } else {
        responseText = "END Secret Word updated.";
        actionHeader = "RESET_SECRET_DONE";
      }
    } else {
      responseText = `END Invalid option. Dial ${SERVICE_CODE} again.`;
      actionHeader = "INVALID";
    }
  }

  return new NextResponse(responseText, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Soko-Action": actionHeader,
      "X-Soko-Session": sessionId,
      "X-Soko-Phone": phoneNumber,
      "X-Soko-Sms-Sent": String(smsSent),
    },
  });
}
