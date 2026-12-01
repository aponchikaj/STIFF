"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { CityScene } from "@/components/city-scene";
import {
  EntryButton,
  EntryError,
  EntryField,
  EntryPanel,
  linkClass,
} from "@/components/entry/parts";
import { Sprite } from "@/components/sprite";
import { Loading } from "@/components/ui";
import { ApiError, errorMessages } from "@/lib/api";
import { useLogin, useSignedInRedirect } from "@/lib/queries";

/**
 * Sign in to the shop's session, the only session there is. The field takes
 * a handle or an email because the backend's `LoginDto` does.
 */
function LoginForm() {
  const params = useSearchParams();
  const login = useLogin();

  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [password, setPassword] = useState("");

  // Only ever an in-app path: anything else is discarded, not sanitised.
  const raw = params.get("next");
  const next = raw && /^\/[^/\\]/.test(raw) ? raw : null;

  const { pending } = useSignedInRedirect({ to: next, withoutSide: "/" });

  const error = login.error;
  const errors =
    error instanceof ApiError && (error.status === 401 || error.status === 400)
      ? error.status === 401
        ? ["Handle or password is incorrect."]
        : errorMessages(error)
      : errorMessages(error);

  if (pending) return <Loading />;

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        login.mutate({ emailOrUsername: emailOrUsername.trim(), password });
      }}
    >
      <h1 className="font-display text-[32px] uppercase leading-none text-bone">Log in</h1>

      <EntryField
        label="Handle or email"
        value={emailOrUsername}
        onChange={(e) => setEmailOrUsername(e.target.value)}
        autoComplete="username"
        autoCapitalize="none"
        required
        autoFocus
      />
      <EntryField
        label="Password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="current-password"
        required
      />

      <EntryError messages={errors} />

      <EntryButton loading={login.isPending}>Log in</EntryButton>

      <p className="font-body text-[16px] text-ink-muted">
        New here?{" "}
        <Link href="/join" className={linkClass}>
          Join the game
        </Link>
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="relative min-h-dvh overflow-hidden bg-void">
      <CityScene fit="cover" still dim={0.7} className="absolute inset-0" />
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-5 px-4 py-[max(1.5rem,env(safe-area-inset-top))]">
        <Link
          href="/"
          aria-label="STIFF, back to the title"
          className="self-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
        >
          <Sprite name="type_wordmark_small" scale={3} />
        </Link>
        <EntryPanel>
          <Suspense fallback={<Loading />}>
            <LoginForm />
          </Suspense>
        </EntryPanel>
      </div>
    </main>
  );
}
