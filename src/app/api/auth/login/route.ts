import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  createSessionToken,
  validateCredentials,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { username?: string; password?: string };
    const username = body.username?.trim() || "";
    const password = body.password || "";

    const user = validateCredentials(username, password);
    if (!user) {
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }

    const token = await createSessionToken(user);
    const res = NextResponse.json({ ok: true, user });
    // On Vercel, Stripe Checkout is a cross-site redirect back to /success.
    // SameSite=None keeps the session cookie so the user is not forced to login again.
    const onVercel = Boolean(process.env.VERCEL);
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: onVercel ? "none" : "lax",
      secure: onVercel || process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Login failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
