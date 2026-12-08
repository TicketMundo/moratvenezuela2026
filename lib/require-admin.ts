import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifySession } from "@/lib/jwt";
import { COOKIE_NAME } from "@/lib/jwt-constants";

// Checked in each route handler because middleware does not cover /api and is bypassable on this Next version.
export async function requireAdmin(): Promise<NextResponse | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;

    if (token && verifySession(token)) {
      return null;
    }
  } catch (err) {
    console.error("[requireAdmin]", err);
  }

  return NextResponse.json(
    { error: "No autorizado" },
    { status: 401, headers: { "Cache-Control": "no-store" } }
  );
}
