import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { getPlatforms } from "../../../lib/platforms";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
  const { id } = await params;
  const platform = (await getPlatforms()).find((item) => item.id === id);
  if (!platform) return NextResponse.redirect(new URL("/platforms", request.url));
  await prisma.learnerPlatformActivity.upsert({
    where: { userId_platformId: { userId: user.id, platformId: id } },
    create: { userId: user.id, platformId: id, visits: 1 },
    update: { visits: { increment: 1 }, lastVisitedAt: new Date() },
  }).catch(() => null);
  return NextResponse.redirect(new URL(platform.href, request.url));
}
