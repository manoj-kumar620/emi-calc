import { NextResponse } from "next/server";
import { z } from "zod";

import { findUserByCredentials, startSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(200),
});

// ponytail: no rate limiting / lockout — add one (e.g. Upstash ratelimit) before real traffic.
export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    const user = parsed.success ? await findUserByCredentials(parsed.data.email, parsed.data.password) : null;
    if (!user) return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    await startSession(user.id);
    return NextResponse.json({ user });
  } catch (error) {
    console.error("Login failed", error);
    return NextResponse.json({ error: "Could not sign in" }, { status: 500 });
  }
}
