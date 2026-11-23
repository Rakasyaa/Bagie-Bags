import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "bagiee_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 jam

export interface AdminSession {
  email: string;
  name: string;
  role: "admin";
  exp: number;
}

function getSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || "bagiee-dev-admin-secret-change-in-prod";
}

function getAdminCredentials() {
  return {
    email: (process.env.ADMIN_DEMO_EMAIL || "admin@bagieebags.com").toLowerCase(),
    password: process.env.ADMIN_DEMO_PASSWORD || "bagiee-admin-2026",
    name: "Bagiee Studio Admin",
  };
}

function sign(payload: string): string {
  return createHmac("sha256", getSecret()).update(payload).digest("base64url");
}

function encodeSession(session: AdminSession): string {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function decodeSession(token: string): AdminSession | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = sign(payload);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as AdminSession;
    if (parsed.role !== "admin" || typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function verifyAdminCredentials(email: string, password: string): AdminSession | null {
  const creds = getAdminCredentials();
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail !== creds.email) return null;

  const a = Buffer.from(password);
  const b = Buffer.from(creds.password);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  return {
    email: creds.email,
    name: creds.name,
    role: "admin",
    exp: Date.now() + SESSION_TTL_MS,
  };
}

export async function createAdminSessionCookie(session: AdminSession): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, encodeSession(session), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete({ name: COOKIE_NAME, path: "/admin" });
}

/**
 * Validasi otorisasi admin di server.
 * TODO(Phase 5): ganti dengan pengecekan session Supabase Auth + `profiles.role === 'admin'`.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return decodeSession(token);
}

