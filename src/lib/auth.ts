import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "booking_demo_session";

export type SessionUser = {
  username: string;
  name: string;
};

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET must be set (min 16 characters)");
  }
  return new TextEncoder().encode(secret);
}

export function getMainUser(): { username: string; password: string; name: string } {
  return {
    username: process.env.AUTH_USERNAME || "shahzaib",
    password: process.env.AUTH_PASSWORD || "demo",
    name: process.env.AUTH_DISPLAY_NAME || "Shahzaib Tariq",
  };
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({ username: user.username, name: user.name })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    const username = typeof payload.username === "string" ? payload.username : null;
    const name = typeof payload.name === "string" ? payload.name : null;
    if (!username || !name) return null;
    return { username, name };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function validateCredentials(username: string, password: string): SessionUser | null {
  const main = getMainUser();
  if (username === main.username && password === main.password) {
    return { username: main.username, name: main.name };
  }
  return null;
}
