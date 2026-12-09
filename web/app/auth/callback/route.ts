import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const next = request.nextUrl.searchParams.get("next");
  const candidate = next ? new URL(next, request.url) : new URL("/studio/", request.url);
  const destination = candidate.origin === request.nextUrl.origin ? candidate : new URL("/studio/", request.url);

  return NextResponse.redirect(destination);
}
