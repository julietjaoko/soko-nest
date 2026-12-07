import { NextRequest, NextResponse } from "next/server";
import { sendAfricasTalkingSms } from "@/lib/africasTalking";
import {
  createUssdBookingInSupabase,
  getUssdBookingStatusFromSupabase,
} from "@/lib/supabase/repository";
import { getSupabaseServerClient } from "@/lib/supabase/server";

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
  return new NextResponse(
    `Soko Nest Africa's Talking USSD Webhook Active (${SERVICE_CODE}). Database: ${
      supabase ? "Supabase connected" : "Local fallback"
    }.`,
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

  let responseText = "";
  let actionHeader = "NONE";
  let smsSent = false;

  if (normalized === "") {
    responseText = [
      "CON Welcome to Soko Nest",
      "1. Book Today (KES 100)",
      "2. Weekly Pass (KES 500)",
      "3. Check Booking Status",
    ].join("\n");
    actionHeader = "MAIN_MENU";
  } else if (normalized === "1" || normalized === "2") {
    const plan = normalized === "2" ? "weekly" : "daily";
    const feeLabel = plan === "weekly" ? "KES 500 Weekly Pass" : "KES 100";
    actionHeader = plan === "weekly" ? "BOOK_WEEKLY" : "BOOK_DAILY";

    responseText =
      plan === "weekly"
        ? "END Weekly Pass prompt sent (KES 500, Lipa na M-Pesa Till, KES 0 fee). Your secret Pickup OTP will arrive by SMS."
        : "END Payment prompt sent (Lipa na M-Pesa Till, KES 0 fee). Your secret Pickup OTP will arrive by SMS.";

    if (source === "africas_talking" && phoneNumber) {
      let otp = generatePickupOtp();
      let childLabel = "your child";

      if (supabase) {
        try {
          const created = await createUssdBookingInSupabase(supabase, {
            phoneNumber,
            plan,
          });
          otp = created.booking.pickup_otp;
          childLabel = created.child.name;
        } catch (err) {
          console.error("[USSD] Supabase booking insert failed:", err);
        }
      }

      const sms = await sendAfricasTalkingSms(
        phoneNumber,
        `Soko Nest: ${feeLabel} Lipa na M-Pesa Buy Goods (Till - KES 0 fee) confirmed for ${childLabel}. Drop off with caregiver (1-tap check-in). Secret Pickup OTP: ${otp}.`
      );
      smsSent = sms.sent;
    }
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
        "END Check your SMS Inbox for your latest Wakulima Market Nest check-in confirmation and secret Pickup OTP.";
    }
  } else {
    responseText = `END Invalid option. Dial ${SERVICE_CODE} again.`;
    actionHeader = "INVALID";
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
