import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "../../../lib/auth";

export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.redirect(new URL("/login", request.url));

  const requestedPath = request.nextUrl.searchParams.get("next") || "/platforms";
  let destination = new URL("/platforms", request.url);
  try {
    const candidate = new URL(requestedPath, request.url);
    if (candidate.origin === request.nextUrl.origin) destination = candidate;
  } catch {
    // Keep the safe default destination.
  }

  if (user.role === "admin" && destination.pathname === "/platforms") {
    destination = new URL("/admin/platforms", request.url);
  }

  return NextResponse.redirect(destination);
}
