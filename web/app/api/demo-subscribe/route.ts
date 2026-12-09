import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "../../../lib/auth";

export async function POST(request: NextRequest) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const existing = (request.cookies.get("nxv-subscribed-uid")?.value ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  if (!existing.includes(user.id)) existing.push(user.id);

  const response = NextResponse.json({ subscribed: true }, { status: 200 });
  response.cookies.set("nxv-subscribed-uid", existing.join(","), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
