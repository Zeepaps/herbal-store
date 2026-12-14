import { Suspense } from "react";
import Link from "next/link";
import { LoginForm } from "./LoginForm";

const notices: Record<string, string> = {
  "not-admin": "This account does not have admin access.",
  confirmed: "Email confirmed. You can sign in now.",
  "confirm-failed": "That confirmation link did not work. Try signing in, or create the account again.",
};

type Params = Promise<{ error?: string; confirmed?: string }>;

// Reading the URL (?error=...) happens at request time, so it sits inside Suspense.
async function Form({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const notice = notices[params.error ?? ""] ?? (params.confirmed ? notices.confirmed : undefined);
  return <LoginForm notice={notice} />;
}

export default function LoginPage({ searchParams }: { searchParams: Params }) {

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-8 shadow-sm">
        <Link href="/" className="mb-6 flex items-center gap-2.5 text-forest-900">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#2F5233" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15" />
            <path d="M5 19c3-4 6-7 10-9" />
          </svg>
          <span className="font-serif text-2xl font-bold">[Brand Name]</span>
        </Link>
        <h1 className="mb-1 text-3xl font-semibold">Welcome back</h1>
        <p className="mb-6 text-sm text-ink-soft">Sign in to your account.</p>
        <Suspense fallback={null}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
