import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { clearSession, createActionToken, currentUser, hashPassword, issueSession, sendAuthEmail, tokenHash, verifyPassword } from "../../../lib/auth";

export const dynamic = "force-dynamic";
const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body.action !== "string") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const action = body.action;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });

  try {
    if (action === "signup") {
      if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
        return NextResponse.json({ error: "Email verification is not configured. Set RESEND_API_KEY and EMAIL_FROM before creating accounts." }, { status: 503 });
      }
      const password = typeof body.password === "string" ? body.password : "";
      const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
      if (!email || password.length < 8 || fullName.length < 2) return NextResponse.json({ error: "Enter your name, a valid email, and a password with at least 8 characters." }, { status: 400 });
      if (await prisma.profile.findUnique({ where: { email }, select: { id: true } })) return NextResponse.json({ error: "An account may already use this email. Try logging in instead." }, { status: 409 });
      const userId = randomUUID();
      const user = await prisma.$transaction(async (tx) => {
        const profile = await tx.profile.create({ data: { id: userId, email, fullName, passwordHash: await hashPassword(password), wallet: { create: { balance: 50 } } } });
        await tx.coinTransaction.create({ data: { userId, rewardType: "signup", amount: 50, referenceId: userId, idempotencyKey: "signup", balanceAfter: 50 } });
        return profile;
      });
      const token = await createActionToken(user.id, "verify_email");
      const verifyUrl = `${siteUrl()}/api/auth?token=${encodeURIComponent(token)}`;
      await sendAuthEmail(email, "Verify your NxGenVarsity email", `Confirm your email address: ${verifyUrl}`, `<p>Welcome to NxGenVarsity!</p><p><a href="${verifyUrl}">Verify your email address</a>. This link expires in 24 hours.</p>`);
      return NextResponse.json({ message: "Account created. Check your email to confirm your address, then sign in." }, { status: 201 });
    }
    if (action === "login") {
      const user = await prisma.profile.findUnique({ where: { email }, select: { id: true, passwordHash: true, emailVerifiedAt: true } });
      if (!user?.passwordHash || !await verifyPassword(String(body.password ?? ""), user.passwordHash)) return NextResponse.json({ error: "That email and password combination didn’t match." }, { status: 401 });
      if (!user.emailVerifiedAt) return NextResponse.json({ error: "Please confirm your email using the link we sent before signing in." }, { status: 403 });
      await issueSession(user.id, body.rememberMe === true);
      return NextResponse.json({ ok: true });
    }
    if (action === "forgot") {
      const user = await prisma.profile.findUnique({ where: { email }, select: { id: true } });
      if (user) {
        const token = await createActionToken(user.id, "reset_password");
        const resetUrl = `${siteUrl()}/reset-password?token=${encodeURIComponent(token)}`;
        await sendAuthEmail(email, "Reset your NxGenVarsity password", `Reset your password: ${resetUrl}`, `<p><a href="${resetUrl}">Choose a new password</a>. This link expires in one hour.</p>`);
      }
      return NextResponse.json({ message: "If an account exists for that address, a password reset link is on its way." });
    }
    if (action === "resend-verification") {
      const user = await prisma.profile.findUnique({ where: { email }, select: { id: true, emailVerifiedAt: true } });
      if (user && !user.emailVerifiedAt) {
        const token = await createActionToken(user.id, "verify_email");
        const url = `${siteUrl()}/api/auth?token=${encodeURIComponent(token)}`;
        await sendAuthEmail(email, "Verify your NxGenVarsity email", `Confirm your email address: ${url}`, `<p><a href="${url}">Verify your email address</a>. This link expires in 24 hours.</p>`);
      }
      return NextResponse.json({ message: "If the account needs verification, a new link is on its way." });
    }
    if (action === "reset") {
      const token = typeof body.token === "string" ? body.token : "";
      const password = typeof body.password === "string" ? body.password : "";
      const row = await prisma.authToken.findFirst({ where: { tokenHash: tokenHash(token), purpose: "reset_password", expiresAt: { gt: new Date() } } });
      if (!row || password.length < 8) return NextResponse.json({ error: "This reset link expired. Request a fresh link and use a password with at least 8 characters." }, { status: 400 });
      await prisma.$transaction([prisma.profile.update({ where: { id: row.userId }, data: { passwordHash: await hashPassword(password) } }), prisma.authToken.deleteMany({ where: { userId: row.userId, purpose: "reset_password" } })]);
      return NextResponse.json({ ok: true });
    }
    if (action === "logout") { await clearSession(); return NextResponse.json({ ok: true }); }
    if (action === "session") return NextResponse.json({ user: await currentUser() });
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed.";
    return NextResponse.json({ error: message.includes("Configure RESEND") ? "Account email is not configured. Set RESEND_API_KEY and EMAIL_FROM." : "We couldn’t complete that request. Please try again." }, { status: 503 });
  }
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const row = await prisma.authToken.findFirst({ where: { tokenHash: tokenHash(token), purpose: "verify_email", expiresAt: { gt: new Date() } } });
  if (!row) return NextResponse.redirect(new URL("/login?auth=verify-error", request.url));
  await prisma.$transaction([prisma.profile.update({ where: { id: row.userId }, data: { emailVerifiedAt: new Date() } }), prisma.authToken.deleteMany({ where: { userId: row.userId, purpose: "verify_email" } })]);
  return NextResponse.redirect(new URL("/login?confirmed=1", request.url));
}
