import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in to redeem a coupon." }, { status: 401 });
  const body = await request.json().catch(() => null) as { courseSlug?: unknown; code?: unknown } | null;
  if (!body || typeof body.courseSlug !== "string" || !/^[a-z0-9-]{2,100}$/i.test(body.courseSlug)
    || typeof body.code !== "string" || body.code.trim().length < 4 || body.code.trim().length > 128) {
    return NextResponse.json({ error: "Enter a valid course and coupon code." }, { status: 400 });
  }
  const courseSlug = body.courseSlug.toLowerCase();
  const couponCode = body.code.trim();

  try {
    const result = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${user.id}, 0))`;
      const recentAttempts = await tx.couponRedemptionAttempt.count({ where: { userId: user.id, attemptedAt: { gt: new Date(Date.now() - 15 * 60 * 1000) } } });
      if (recentAttempts >= 10) return { limited: true as const };
      await tx.couponRedemptionAttempt.create({ data: { userId: user.id } });

      const course = await tx.course.findUnique({ where: { slug: courseSlug } });
      if (!course?.published) return { invalid: true as const };
      const existing = await tx.enrollment.findUnique({ where: { userId_courseId: { userId: user.id, courseId: course.id } } });
      if (existing?.status === "active") return { enrollmentId: existing.id, slug: course.slug, alreadyEnrolled: true };
      if (existing?.status === "revoked") return { invalid: true as const };

      const hash = createHash("sha256").update(couponCode.toUpperCase()).digest("hex");
      const coupons = await tx.$queryRaw<Array<{ id: string; discount_percent: number; max_redemptions: number | null; redemption_count: number; starts_at: Date | null; ends_at: Date | null; active: boolean }>>`
        SELECT id, discount_percent, max_redemptions, redemption_count, starts_at, ends_at, active
        FROM coupons WHERE course_id = ${course.id}::uuid AND code_hash = ${hash} FOR UPDATE`;
      const coupon = coupons[0];
      const now = new Date();
      if (!coupon || !coupon.active || coupon.discount_percent !== 100
        || (coupon.starts_at && coupon.starts_at > now) || (coupon.ends_at && coupon.ends_at <= now)
        || (coupon.max_redemptions !== null && coupon.redemption_count >= coupon.max_redemptions)) return { invalid: true as const };

      const enrollment = await tx.enrollment.upsert({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
        create: { userId: user.id, courseId: course.id, status: "active", source: "coupon", amountPaidPaise: 0, accessGrantedAt: now },
        update: { status: "active", source: "coupon", amountPaidPaise: 0, accessGrantedAt: now },
      });
      await tx.couponRedemption.create({ data: { couponId: coupon.id, userId: user.id, enrollmentId: enrollment.id } });
      await tx.coupon.update({ where: { id: coupon.id }, data: { redemptionCount: { increment: 1 } } });
      await tx.auditEvent.create({ data: { actorUserId: user.id, eventType: "coupon.redeemed", targetType: "enrollment", targetId: enrollment.id, metadata: { course_id: course.id, coupon_id: coupon.id } } });
      return { enrollmentId: enrollment.id, slug: course.slug, alreadyEnrolled: false };
    }, { isolationLevel: "Serializable" });

    if ("limited" in result) return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
    if ("invalid" in result) return NextResponse.json({ error: "This coupon cannot be used for this course." }, { status: 422 });
    return NextResponse.json({ enrollment: { enrollment_id: result.enrollmentId, course_slug: result.slug, already_enrolled: result.alreadyEnrolled } });
  } catch {
    return NextResponse.json({ error: "This coupon cannot be used for this course." }, { status: 422 });
  }
}
