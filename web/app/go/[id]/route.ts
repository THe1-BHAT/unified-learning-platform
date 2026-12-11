import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { getPlatforms } from "../../../lib/platforms";

function publicOrigin(request: NextRequest) {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwardedHost && (forwardedProto === "https" || forwardedProto === "http")) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  const requestOrigin = new URL(request.url).origin;
  const requestHostname = new URL(requestOrigin).hostname;
  const requestIsLocal = requestHostname === "localhost" || requestHostname === "127.0.0.1" || requestHostname === "::1";
  if (!requestIsLocal) return requestOrigin;

  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL;
  if (configuredOrigin) {
    try {
      const configured = new URL(configuredOrigin);
      const configuredIsLocal = configured.hostname === "localhost" || configured.hostname === "127.0.0.1" || configured.hostname === "::1";
      if ((configured.protocol === "https:" || configured.protocol === "http:") && !configuredIsLocal) return configured.origin;
    } catch {
      // Fall back to the request origin when the public URL is not configured correctly.
    }
  }
  return requestOrigin;
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) {
    const login = new URL("/login", publicOrigin(request));
    login.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
  const { id } = await params;
  const platform = (await getPlatforms()).find((item) => item.id === id);
  if (!platform) return NextResponse.redirect(new URL("/platforms", publicOrigin(request)));
  await prisma.learnerPlatformActivity.upsert({
    where: { userId_platformId: { userId: user.id, platformId: id } },
    create: { userId: user.id, platformId: id, visits: 1 },
    update: { visits: { increment: 1 }, lastVisitedAt: new Date() },
  }).catch(() => null);
  return NextResponse.redirect(new URL(platform.href, publicOrigin(request)));
}
