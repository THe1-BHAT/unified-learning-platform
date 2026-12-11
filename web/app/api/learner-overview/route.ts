import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import type { Prisma } from "../../../../generated/prisma/client";
import { currentUser } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";

export const dynamic = "force-dynamic";

function unavailable() {
  return NextResponse.json(
    { error: "Learner overview is not ready. Apply the Prisma schema and try again." },
    { status: 503 },
  );
}

export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const showAll = request.nextUrl.searchParams.get("leaderboard") === "all";
  const requestedOffset = Number(request.nextUrl.searchParams.get("offset") || 0);
  const leaderboardOffset = showAll && Number.isSafeInteger(requestedOffset)
    ? Math.min(Math.max(requestedOffset, 0), 10000)
    : 0;

  const [wallet, profile, stats, progress, completions, allLeaders] = await Promise.all([
    prisma.coinWallet.findUnique({ where: { userId: user.id } }),
    prisma.profile.findUnique({ where: { id: user.id } }),
    prisma.learnerActivityStats.findUnique({ where: { userId: user.id } }),
    prisma.learnerStudioProgress.findUnique({ where: { userId: user.id } }),
    prisma.learnerStudioCompletion.findMany({ where: { userId: user.id }, select: { activityType: true, activityKey: true } }),
    prisma.coinWallet.findMany({ where: { user: { role: "learner", showOnLeaderboard: true } }, orderBy: [{ balance: "desc" }, { userId: "asc" }], include: { user: { select: { id: true, fullName: true, email: true } } }, take: showAll ? 100 : 3, skip: leaderboardOffset }),
  ]);
  const leaderboard = allLeaders.map((entry, index) => ({ user_id: entry.userId, display_name: entry.user.fullName || entry.user.email?.split("@")[0] || "Learner", coins: Number(entry.balance), rank: leaderboardOffset + index + 1 }));

  return NextResponse.json({
    user_id: user.id,
    name: profile?.fullName || user.fullName || user.email?.split("@")[0] || "Learner",
    balance: Number(wallet?.balance ?? 0),
    watch_seconds: Number(stats?.watchSeconds ?? 0),
    tests_taken: Number(stats?.testsTaken ?? 0),
    welcome_seen: Boolean(stats?.welcomeSeenAt),
    show_on_leaderboard: Boolean(profile?.showOnLeaderboard),
    leaderboard,
    studio_progress: progress?.progress ?? null,
    studio_completions: completions.map(({ activityType, activityKey }) => ({ activity_type: activityType, activity_key: activityKey })),
  });
}

export async function POST(request: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  if (typeof body.show_on_leaderboard === "boolean") {
    const updatedProfile = await prisma.profile.update({ where: { id: user.id }, data: { showOnLeaderboard: body.show_on_leaderboard }, select: { showOnLeaderboard: true } }).catch(() => null);
    if (!updatedProfile) {
      return NextResponse.json({ error: "Your learner profile could not be updated. Please sign out and back in, then try again." }, { status: 400 });
    }

    return NextResponse.json({ show_on_leaderboard: updatedProfile.showOnLeaderboard });
  }

  const completion = body.completion as { activity_type?: unknown; activity_key?: unknown } | undefined;
  if (completion) {
    const activityType = completion.activity_type;
    const activityKey = completion.activity_key;
    if ((activityType !== "video" && activityType !== "quiz")
      || typeof activityKey !== "string"
      || !/^[a-zA-Z0-9:_-]{1,120}$/.test(activityKey)) {
      return NextResponse.json({ error: "Invalid learning activity completion." }, { status: 400 });
    }
    try {
      const result = await prisma.$transaction(async (tx) => {
        const created = await tx.learnerStudioCompletion.createMany({ data: [{ userId: user.id, activityType, activityKey }], skipDuplicates: true });
        const amount = created.count ? (activityType === "video" ? 10 : 15) : 0;
        if (amount) {
          const wallet = await tx.coinWallet.upsert({ where: { userId: user.id }, create: { userId: user.id, balance: amount }, update: { balance: { increment: amount } } });
          await tx.coinTransaction.create({ data: { userId: user.id, rewardType: activityType === "video" ? "video_completion" : "quiz_completion", amount, referenceId: randomUUID(), idempotencyKey: `studio:${activityType}:${activityKey}`, balanceAfter: wallet.balance } });
        }
        const wallet = await tx.coinWallet.findUnique({ where: { userId: user.id } });
        return { completed: true, newly_completed: Boolean(created.count), coins_awarded: amount, coin_balance: wallet?.balance ?? 0n };
      });
      if (result.newly_completed) {
        await prisma.learnerPlatformActivity.upsert({ where: { userId_platformId: { userId: user.id, platformId: "learning-studio" } }, create: { userId: user.id, platformId: "learning-studio", completedWork: 1 }, update: { completedWork: { increment: 1 } } }).catch(() => null);
      }
      return NextResponse.json({ activity_type: activityType, activity_key: activityKey, completed: result.completed, coins_awarded: result.coins_awarded, balance: Number(result.coin_balance) });
    } catch { return unavailable(); }
  }

  if (body.studio_progress && typeof body.studio_progress === "object" && !Array.isArray(body.studio_progress)) {
    const serialized = JSON.stringify(body.studio_progress);
    if (new TextEncoder().encode(serialized).length > 262144) {
      return NextResponse.json({ error: "Learning progress is too large to save." }, { status: 413 });
    }
    const savedProgress = body.studio_progress as Prisma.InputJsonObject;
    const doneCount = Array.isArray(savedProgress.done) ? savedProgress.done.length : 0;
    await prisma.learnerStudioProgress.upsert({ where: { userId: user.id }, create: { userId: user.id, progress: savedProgress }, update: { progress: savedProgress } }).catch(() => null);
    await prisma.learnerPlatformActivity.upsert({ where: { userId_platformId: { userId: user.id, platformId: "learning-studio" } }, create: { userId: user.id, platformId: "learning-studio", completedWork: doneCount }, update: { completedWork: doneCount } }).catch(() => null);
    return NextResponse.json({ saved: true });
  }

  const activityKey = typeof body.activity_key === "string" ? body.activity_key : null;
  const rawSeconds = typeof body.watch_seconds === "number" ? body.watch_seconds : 0;
  const watchSeconds = Math.floor(rawSeconds);
  const markWelcomeSeen = body.mark_welcome_seen === true;

  if (watchSeconds < 0 || watchSeconds > 60) {
    return NextResponse.json({ error: "Watch time update must be between 0 and 60 seconds" }, { status: 400 });
  }
  if (activityKey || watchSeconds > 0 || markWelcomeSeen) {
    await prisma.learnerActivityStats.upsert({ where: { userId: user.id }, create: { userId: user.id, watchSeconds, welcomeSeenAt: markWelcomeSeen ? new Date() : null }, update: { watchSeconds: { increment: watchSeconds }, ...(markWelcomeSeen ? { welcomeSeenAt: new Date() } : {}) } }).catch(() => null);
  }

  const stats = await prisma.learnerActivityStats.findUnique({ where: { userId: user.id } });

  return NextResponse.json({
    watch_seconds: Number(stats?.watchSeconds ?? 0),
    tests_taken: Number(stats?.testsTaken ?? 0),
    welcome_seen: Boolean(stats?.welcomeSeenAt),
  });
}
