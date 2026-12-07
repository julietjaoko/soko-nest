import { NextRequest, NextResponse } from "next/server";
import {
  fetchFullStateFromSupabase,
  resetSupabaseToSeed,
  saveFullStateToSupabase,
} from "@/lib/supabase/repository";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { SokoNestState } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { mode: "local", state: null },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  const state = await fetchFullStateFromSupabase(supabase);
  if (!state) {
    return NextResponse.json(
      { mode: "local", state: null, error: "Supabase tables not ready" },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    { mode: "supabase", state },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: NextRequest) {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ mode: "local", saved: false }, { status: 200 });
  }

  try {
    const body = (await request.json()) as {
      action?: "reset" | "sync";
      state?: SokoNestState;
    };

    if (body.action === "reset") {
      const fresh = await resetSupabaseToSeed(supabase);
      return NextResponse.json({ mode: "supabase", saved: true, state: fresh }, { status: 200 });
    }

    if (body.state) {
      await saveFullStateToSupabase(supabase, body.state);
      return NextResponse.json({ mode: "supabase", saved: true }, { status: 200 });
    }

    return NextResponse.json({ mode: "supabase", saved: false }, { status: 400 });
  } catch (err) {
    console.error("[/api/state POST] Error:", err);
    return NextResponse.json({ mode: "supabase", saved: false }, { status: 500 });
  }
}
