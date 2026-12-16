"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { LogoutButton } from "@/components/LogoutButton";

type User = { username: string; name: string };

export function SiteHeaderNav() {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        setUser(null);
        return;
      }
      const data = (await res.json()) as { user: User | null };
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [pathname, refresh]);

  if (!ready) {
    return <span className="text-xs text-slate-400">…</span>;
  }

  if (!user) {
    return (
      <Link href="/login" className="hover:text-sky-700">
        Sign in
      </Link>
    );
  }

  return (
    <>
      <Link href="/" className="hover:text-sky-700">
        Offers
      </Link>
      <Link href="/contact" className="hover:text-sky-700">
        Contact / CRM
      </Link>
      <Link href="/admin" className="hover:text-sky-700">
        Admin
      </Link>
      <span className="hidden text-xs text-slate-500 sm:inline">{user.name}</span>
      <LogoutButton onLoggedOut={() => setUser(null)} />
    </>
  );
}
