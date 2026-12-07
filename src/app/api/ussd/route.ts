import { NextRequest, NextResponse } from "next/server";

interface UssdPayload {
  sessionId: string;
  phoneNumber: string;
  text: string;
}

async function parseUssdRequest(request: NextRequest): Promise<UssdPayload> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const body = (await request.json().catch(() => ({}))) as Partial<UssdPayload>;
    return {
      sessionId: String(body.sessionId ?? "sim-session"),
      phoneNumber: String(body.phoneNumber ?? "+254712000412"),
      text: String(body.text ?? "").trim(),
    };
  }

  // Standard Africa's Talking USSD Sandbox webhook sends application/x-www-form-urlencoded
  const rawBody = await request.text();
  const params = new URLSearchParams(rawBody);
  return {
    sessionId: params.get("sessionId") ?? "at-sandbox-session",
    phoneNumber: params.get("phoneNumber") ?? "",
    text: (params.get("text") ?? "").trim(),
  };
}

export async function GET() {
  return new NextResponse(
    "Soko Nest Africa's Talking USSD Webhook Active. Send POST with sessionId, phoneNumber, and text.",
    {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    }
  );
}

export async function POST(request: NextRequest) {
  const { sessionId, phoneNumber, text } = await parseUssdRequest(request);

  let responseText = "";
  let actionHeader = "NONE";

  if (text === "") {
    responseText = [
      "CON Welcome to Soko Nest",
      "1. Book Today (KES 100)",
      "2. Weekly Pass (KES 500)",
      "3. Today's SMS Report",
    ].join("\n");
    actionHeader = "MAIN_MENU";
  } else if (text === "1") {
    responseText =
      "END Payment prompt sent (Lipa na M-Pesa Till, KES 0 fee). Your secret Pickup OTP will arrive by SMS.";
    actionHeader = "BOOK_DAILY";
  } else if (text === "2") {
    responseText =
      "END Weekly Pass prompt sent (KES 500, Lipa na M-Pesa Till, KES 0 fee). Your secret Pickup OTP will arrive by SMS.";
    actionHeader = "BOOK_WEEKLY";
  } else if (text === "3") {
    responseText = "END Ripoti ya leo imetumwa kwa SMS.";
    actionHeader = "SEND_REPORT_SMS";
  } else {
    responseText = "END Chaguo batili. Piga *384*254# tena.";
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
    },
  });
}
