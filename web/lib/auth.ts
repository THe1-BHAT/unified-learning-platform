import "server-only";

import { createHash, createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

const scrypt = promisify(scryptCallback);
const SESSION_COOKIE = "nxv-session";
const SESSION_SECONDS = 60 * 60 * 24 * 30;

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("AUTH_SECRET must contain at least 32 characters.");
  return value;
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await scrypt(password, salt, 64) as Buffer;
  return `${salt}:${key.toString("hex")}`;
}

export async function verifyPassword(password: string, encoded: string) {
  const [salt, hash] = encoded.split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = await scrypt(password, salt, expected.length) as Buffer;
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function issueSession(userId: string, rememberMe: boolean) {
  const expires = Math.floor(Date.now() / 1000) + (rememberMe ? SESSION_SECONDS : 60 * 60 * 12);
  const payload = Buffer.from(JSON.stringify({ sub: userId, exp: expires })).toString("base64url");
  const signature = createHmac("sha256", secret()).update(payload).digest("base64url");
  const jar = await cookies();
  jar.set(SESSION_COOKIE, `${payload}.${signature}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: rememberMe ? SESSION_SECONDS : undefined,
  });
}

export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function currentUser() {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", secret()).update(payload).digest();
  let supplied: Buffer;
  try { supplied = Buffer.from(signature, "base64url"); } catch { return null; }
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sub: string; exp: number };
    if (session.exp <= Date.now() / 1000) return null;
    return prisma.profile.findUnique({ where: { id: session.sub }, select: { id: true, email: true, fullName: true, emailVerifiedAt: true } });
  } catch { return null; }
}

export async function sendAuthEmail(to: string, subject: string, text: string, html: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) throw new Error("Configure RESEND_API_KEY and EMAIL_FROM to send account emails.");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, text, html }),
  });
  if (!response.ok) throw new Error("Email provider rejected the message.");
}

export async function createActionToken(userId: string, purpose: "verify_email" | "reset_password") {
  const token = randomBytes(32).toString("base64url");
  await prisma.authToken.deleteMany({ where: { userId, purpose } });
  await prisma.authToken.create({ data: {
    userId, purpose, tokenHash: tokenHash(token),
    expiresAt: new Date(Date.now() + (purpose === "verify_email" ? 24 : 1) * 60 * 60 * 1000),
  } });
  return token;
}
