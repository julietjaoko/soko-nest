export interface AtSmsResult {
  sent: boolean;
  status?: number;
  reason?: string;
}

export async function sendAfricasTalkingSms(
  to: string,
  message: string
): Promise<AtSmsResult> {
  const apiKey = process.env.AT_API_KEY?.trim();
  const username = process.env.AT_USERNAME?.trim() || "sandbox";
  const isLive = process.env.AT_ENV?.trim() === "production";

  if (!apiKey || apiKey === "PASTE_YOUR_SANDBOX_API_KEY_HERE") {
    return { sent: false, reason: "AT_API_KEY not configured for this environment" };
  }

  const normalizedPhone = to.replace(/\s+/g, "").trim();
  if (!normalizedPhone.startsWith("+")) {
    return { sent: false, reason: `Invalid phone number format: ${to}` };
  }

  const endpoint = isLive
    ? "https://api.africastalking.com/version1/messaging"
    : "https://api.sandbox.africastalking.com/version1/messaging";

  const body = new URLSearchParams({
    username,
    to: normalizedPhone,
    message,
  });

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        apiKey,
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("[AT SMS] Failed:", res.status, errText.slice(0, 200));
      return { sent: false, status: res.status, reason: errText.slice(0, 120) };
    }

    console.log(`[AT SMS] Delivered via ${isLive ? "live" : "sandbox"} to ${normalizedPhone}`);
    return { sent: true, status: res.status };
  } catch (err) {
    const reason = err instanceof Error ? err.message : "Unknown network error";
    console.error("[AT SMS] Error:", reason);
    return { sent: false, reason };
  }
}
