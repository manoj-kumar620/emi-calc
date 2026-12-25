import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

import { db } from "@/lib/db";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
}

const COOKIE = "session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

// Only a hash of the token is stored, so a leaked DB can't be replayed as sessions.
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createUser(name: string, email: string, password: string): Promise<SessionUser | null> {
  const id = randomUUID();
  const res = await (await db()).query(
    "INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4) ON CONFLICT (email) DO NOTHING RETURNING id",
    [id, name, email, hashPassword(password)],
  );
  return res.rowCount ? { id, name, email } : null; // null = email already registered
}

export async function findUserByCredentials(email: string, password: string): Promise<SessionUser | null> {
  const res = await (await db()).query("SELECT id, name, email, password_hash FROM users WHERE email = $1", [email]);
  const row = res.rows[0];
  if (!row) {
    hashPassword(password); // keep timing similar whether or not the email exists
    return null;
  }
  return verifyPassword(password, row.password_hash) ? { id: row.id, name: row.name, email: row.email } : null;
}

export async function startSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  await (await db()).query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(secs => $3))",
    [hashToken(token), userId, MAX_AGE_SECONDS],
  );
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await (await db()).query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
  store.delete(COOKIE);
}

/** The logged-in user for this request, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const res = await (await db()).query(
    `SELECT u.id, u.name, u.email FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [hashToken(token)],
  );
  return res.rows[0] ?? null;
}
