import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";
import { safeNextPath } from "@/lib/auth";

type Props = { searchParams: Promise<{ next?: string }> };

async function LoginContent({ searchParams }: Props) {
  const { next: nextPath } = await searchParams;

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold text-slate-900">Sign in</h1>
        <p className="text-sm text-slate-600">
          This demo is protected. Use the main account credentials to continue.
        </p>
      </div>
      <LoginForm nextPath={safeNextPath(nextPath)} />
    </div>
  );
}

export default function LoginPage(props: Props) {
  return (
    <Suspense fallback={<div className="py-20 text-center text-slate-500">Loading…</div>}>
      <LoginContent searchParams={props.searchParams} />
    </Suspense>
  );
}
