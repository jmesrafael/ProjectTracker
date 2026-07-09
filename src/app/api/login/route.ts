import { NextRequest, NextResponse } from "next/server";
import { setAuthCookie } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const { passcode } = await request.json();

  if (typeof passcode !== "string" || passcode !== process.env.TRACKER_PASSCODE) {
    return NextResponse.json({ error: "Incorrect passcode" }, { status: 401 });
  }

  await setAuthCookie();
  return NextResponse.json({ ok: true });
}
