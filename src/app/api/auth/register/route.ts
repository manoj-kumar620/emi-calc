import { NextResponse } from "next/server";
import { z } from "zod";

import { createUser, startSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(254),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }
    const { name, email, password } = parsed.data;
    const user = await createUser(name, email, password);
    if (!user) return NextResponse.json({ error: "This email is already registered" }, { status: 409 });
    await startSession(user.id);
    return NextResponse.json({ user });
  } catch (error) {
    console.error("Register failed", error);
    return NextResponse.json({ error: "Could not create account" }, { status: 500 });
  }
}
