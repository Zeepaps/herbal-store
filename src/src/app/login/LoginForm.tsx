"use client";

import { useActionState, useState } from "react";
import { login, signup } from "./actions";

export function LoginForm({ notice }: { notice?: string }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginState, loginAction, loginPending] = useActionState(login, undefined);
  const [signupState, signupAction, signupPending] = useActionState(signup, undefined);

  const isLogin = mode === "login";
  const state = isLogin ? loginState : signupState;
  const pending = isLogin ? loginPending : signupPending;

  return (
    <form action={isLogin ? loginAction : signupAction} className="flex flex-col gap-4">
      {notice && !state && (
        <p role="status" className="rounded-xl bg-sage-100 px-4 py-3 text-sm text-forest-900">
          {notice}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-semibold text-forest-900">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="rounded-xl border border-[#c9c5b1] bg-white px-4 py-3 text-base outline-none focus:border-forest-700 focus:ring-2 focus:ring-sage-200"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-semibold text-forest-900">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          required
          minLength={isLogin ? undefined : 8}
          className="rounded-xl border border-[#c9c5b1] bg-white px-4 py-3 text-base outline-none focus:border-forest-700 focus:ring-2 focus:ring-sage-200"
        />
        {!isLogin && <span className="text-xs text-ink-soft">At least 8 characters.</span>}
      </div>

      {state?.error && (
        <p role="alert" className="rounded-xl bg-[#fbeeea] px-4 py-3 text-sm text-[#7a2e1f]">
          {state.error}
        </p>
      )}
      {state?.message && (
        <p role="status" className="rounded-xl bg-sage-100 px-4 py-3 text-sm text-forest-900">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="h-12 rounded-full bg-forest-700 font-semibold text-white hover:bg-forest-900 disabled:opacity-60"
      >
        {pending ? "Please wait..." : isLogin ? "Sign in" : "Create account"}
      </button>

      <button
        type="button"
        onClick={() => setMode(isLogin ? "signup" : "login")}
        className="text-sm font-medium text-forest-700 underline underline-offset-4"
      >
        {isLogin ? "New here? Create an account" : "Already have an account? Sign in"}
      </button>
    </form>
  );
}
