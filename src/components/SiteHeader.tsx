import Link from "next/link";
import { Suspense } from "react";
import { SiteHeaderNav } from "@/components/SiteHeaderNav";

export function SiteHeader() {
  return (
    <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="text-lg font-semibold tracking-tight text-slate-900">
          Booking Demo
        </Link>
        <nav className="flex flex-wrap items-center gap-3 text-sm font-medium text-slate-700 sm:gap-4">
          <Suspense fallback={<span className="text-xs text-slate-400">…</span>}>
            <SiteHeaderNav />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
