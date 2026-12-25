import { NextResponse } from "next/server";

import { getSessionUser } from "@/lib/auth";
import { AppState, readState, writeState } from "@/lib/db";

// Node runtime (pg + crypto) and never cached — this reads and writes the logged-in user's data.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const unauthorized = () => NextResponse.json({ error: "Not signed in" }, { status: 401 });

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();
    return NextResponse.json(await readState(user.id));
  } catch (error) {
    console.error("Failed to read state", error);
    return NextResponse.json({ error: "Failed to read state" }, { status: 500 });
  }
}

function isValidState(body: unknown): body is AppState {
  if (!body || typeof body !== "object") return false;
  const state = body as Record<string, unknown>;
  return (
    Array.isArray(state.loans) &&
    Array.isArray(state.payments) &&
    (state.selectedLoanId === null || typeof state.selectedLoanId === "string")
  );
}

export async function PUT(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();
    const body = await request.json();
    if (!isValidState(body)) {
      return NextResponse.json({ error: "Invalid state payload" }, { status: 400 });
    }
    await writeState(user.id, body);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to write state", error);
    return NextResponse.json({ error: "Failed to write state" }, { status: 500 });
  }
}
