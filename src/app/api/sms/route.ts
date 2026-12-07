import { NextRequest, NextResponse } from "next/server";
import { sendAfricasTalkingSms } from "@/lib/africasTalking";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { to?: string; message?: string };
    const to = String(body.to ?? "").trim();
    const message = String(body.message ?? "").trim();

    if (!to || !message) {
      return NextResponse.json(
        { sent: false, reason: "Missing required 'to' or 'message'" },
        { status: 400 }
      );
    }

    const result = await sendAfricasTalkingSms(to, message);
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json({ sent: false, reason: "Invalid JSON payload" }, { status: 400 });
  }
}
