import { NextResponse } from "next/server";

import { endSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    await endSession();
  } catch (error) {
    console.error("Logout failed", error);
  }
  return NextResponse.json({ ok: true });
}
