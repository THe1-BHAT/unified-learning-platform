import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "../../../lib/auth";

export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) return new NextResponse(null, { status: 303, headers: { location: "/login" } });

  const requestedPath = request.nextUrl.searchParams.get("next") || "/platforms";
  let destination = new URL("/platforms", "https://app.invalid");
  try {
    const candidate = new URL(requestedPath, "https://app.invalid");
    if (candidate.origin === "https://app.invalid") destination = candidate;
  } catch {
    // Keep the safe default destination.
  }

  if (user.role === "admin" && destination.pathname === "/platforms") {
    destination = new URL("/admin/platforms", "https://app.invalid");
  }

  const location = `${destination.pathname}${destination.search}${destination.hash}`;
  return new NextResponse(null, { status: 303, headers: { location } });
}
