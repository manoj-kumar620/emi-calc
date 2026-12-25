import { NextResponse } from "next/server";

import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Setup check: open /api/health to see whether the server can reach the database.
// Reveals no secrets — only whether DATABASE_URL exists and a short error code.
// ponytail: delete this route once login works in production.
export async function GET() {
  const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);
  if (!hasDatabaseUrl) {
    return NextResponse.json({ ok: false, hasDatabaseUrl, problem: "DATABASE_URL is not set on this deployment" }, { status: 500 });
  }
  try {
    await (await db()).query("SELECT 1");
    return NextResponse.json({ ok: true, hasDatabaseUrl });
  } catch (error) {
    const e = error as { code?: string; message?: string };
    return NextResponse.json({ ok: false, hasDatabaseUrl, problem: "Could not connect or set up the database", code: e.code ?? e.message?.slice(0, 80) }, { status: 500 });
  }
}
