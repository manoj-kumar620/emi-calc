import { Pool } from "pg";

import type { AppSettings } from "@/store/loan-store";
import type { Loan, Payment } from "@/types/loan";

export interface AppState {
  loans: Loan[];
  payments: Payment[];
  selectedLoanId: string | null;
  settings?: AppSettings;
}

// One pooled connection set per server instance. Cached on globalThis so dev
// hot reloads don't open a new pool each time.
const globalForDb = globalThis as unknown as { __emiPool?: Pool; __emiSchema?: Promise<void> };

function pool(): Pool {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set");
  }
  globalForDb.__emiPool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  return globalForDb.__emiPool;
}

// Each user's whole app state is one JSON document — the client already holds
// the full state and writes it back whole, so no per-field diffing is needed.
// ponytail: JSON blob per user; split into loans/payments tables if you need cross-user queries.
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL
  );
  CREATE TABLE IF NOT EXISTS user_state (
    user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    data       JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
`;

export async function db(): Promise<Pool> {
  globalForDb.__emiSchema ??= pool()
    .query(SCHEMA)
    .then(() => undefined)
    .catch((error) => {
      globalForDb.__emiSchema = undefined; // retry on next request
      throw error;
    });
  await globalForDb.__emiSchema;
  return pool();
}

const EMPTY_STATE: AppState = { loans: [], payments: [], selectedLoanId: null };

export async function readState(userId: string): Promise<AppState> {
  const res = await (await db()).query("SELECT data FROM user_state WHERE user_id = $1", [userId]);
  return (res.rows[0]?.data as AppState | undefined) ?? EMPTY_STATE;
}

export async function writeState(userId: string, state: AppState): Promise<void> {
  await (await db()).query(
    `INSERT INTO user_state (user_id, data) VALUES ($1, $2)
     ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [userId, JSON.stringify(state)],
  );
}
