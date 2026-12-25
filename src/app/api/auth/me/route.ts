import { NextResponse } from "next/server";

import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    return NextResponse.json({ user });
  } catch (error) {
    console.error("Session check failed", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
