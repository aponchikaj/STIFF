"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
import { errorMessages, type EnrolmentRole } from "@/lib/api";
import type { SpriteName } from "@/lib/sprites";
import {
  homeFor,
  useAuthState,
  useEnrol,
  useGameRegister,
  useRules,
  useSignedInRedirect,
} from "@/lib/queries";
import { cn } from "@/lib/utils";

/**
 * Character select, then a name entry.
 *
 * Two paths converge here: signed out registers an account
 * (`POST /game/register`), signed in without a side enrols the existing one
 * (`POST /game/enrolments`). The enrol path still asks for a date of birth
 * because a shop account was never asked its age and the game is 16+.
 */

export default function JoinPage() {
  return (
    <Suspense fallback={<Loading />}>
      <JoinFlow />
    </Suspense>
  );
}

function sideFromParam(raw: string | null): EnrolmentRole | null {
  return raw === "player" || raw === "watcher" ? raw : null;
}

const CARDS: {
  role: EnrolmentRole;
  title: string;
  line: string;
  sprite: SpriteName;
  frame: string;
  name: string;
}[] = [
  {
    role: "player",
    title: "Player",
    line: "3 hearts. Real dares. Beat the clock.",
    sprite: "char_player_idle",
    frame: "border-pink-deep",
    name: "text-pink-soft",
  },
  {
    role: "watcher",
    title: "Watcher",
    line: "Judge the proof. Earn coins for calling it right.",
    sprite: "char_watcher_idle",
    frame: "border-blue",
    name: "text-cyan",
  },
];

/** Whole years between a `YYYY-MM-DD` date and today; null if unparseable. */
function ageOn(birthDate: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < mo || (now.getMonth() + 1 === mo && now.getDate() < d)) age -= 1;
  return age;
}

function JoinFlow() {
  const router = useRouter();
  const rules = useRules();
  const { isSignedIn } = useAuthState();
  const preset = sideFromParam(useSearchParams().get("side"));
  const { pending: leaving } = useSignedInRedirect();

  const [role, setRole] = useState<EnrolmentRole | null>(preset);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const register = useGameRegister();
  const enrol = useEnrol();
  const pending = register.isPending || enrol.isPending;
  const errors = [
    ...(localError ? [localError] : []),
    ...errorMessages(register.error ?? enrol.error),
  ];

  const minimumAge = rules.data?.minimumAge ?? 16;

  async function submit() {
    setLocalError(null);
    if (!role) {
      setLocalError("Pick Player or Watcher first.");
      return;
    }
    const age = ageOn(birthDate);
    if (age !== null && age < minimumAge) {
      setLocalError(
        `You need to be ${minimumAge} or older to play STIFF. Nothing has been created.`,
      );
      return;
    }

    // The mutations hold their own error; a failure only stops the redirect.
    try {
      if (isSignedIn) {
        await enrol.mutateAsync({ role, birthDate: birthDate || undefined });
      } else {
        await register.mutateAsync({
          username: username.trim(),
          password,
          role,
          birthDate,
        });
      }
    } catch {
      return;
    }

    router.push(homeFor(role) ?? "/");
  }

  if (leaving) return <Loading />;

  const label = role ? `Join as ${role}` : "Press start";

  return (
    <main className="relative min-h-dvh overflow-hidden bg-void">
      <CityScene fit="cover" still dim={0.75} className="absolute inset-0" />

      <div className="relative z-10 mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
        <Link href="/" className={cn(linkClass, "self-start")}>
          Back to title
        </Link>

        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <EntryPanel className="flex flex-col gap-3">
            <h1 className="font-display text-[32px] uppercase leading-none text-bone">
              Choose your side
            </h1>
            <div
              role="radiogroup"
              aria-label="Side"
              className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2"
            >
              {CARDS.map((card) => {
                const on = role === card.role;
                return (
                  <label
                    key={card.role}
                    className="relative block cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cyan"
                  >
                    <input
                      type="radio"
                      name="role"
                      value={card.role}
                      checked={on}
                      onChange={() => setRole(card.role)}
                      className="sr-only"
                    />
                    <div
                      className={cn(
                        "frame-step flex h-full flex-col items-center gap-2 border-2 p-3 text-center transition-colors duration-150",
                        on ? "border-pink bg-surface-2" : cn("bg-void", card.frame),
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn("absolute left-2 top-3", on ? "visible" : "invisible")}
                      >
                        <Sprite name="ui_cursor" scale={2} />
                      </span>
                      <Sprite name={card.sprite} scale={4} />
                      <span className={cn("font-pixel text-[22px] uppercase", card.name)}>
                        {card.title}
                      </span>
                      <span className="font-body text-[16px] leading-6 text-ink">{card.line}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </EntryPanel>

          <EntryPanel className="flex flex-col gap-4">
            <h2 className="font-display text-[28px] uppercase leading-none text-bone">
              {isSignedIn ? "Confirm your age" : "Enter your name"}
            </h2>

            {!isSignedIn ? (
              <>
                <EntryField
                  label="Handle"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  autoCapitalize="none"
                  required
                  minLength={3}
                  maxLength={24}
                  pattern="[a-zA-Z0-9_]+"
                  hint="3 to 24 letters, numbers or _. It shows on the board and under every hand-in."
                />
                <EntryField
                  label="Password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={72}
                  hint="8 characters or more."
                />
              </>
            ) : null}

            <EntryField
              label="Date of birth"
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              required
              autoComplete="bday"
              hint={`STIFF is ${minimumAge}+ only. We check this before anything is created.`}
            />

            <EntryError messages={errors} />

            <EntryButton loading={pending}>{label}</EntryButton>

            {!isSignedIn ? (
              <p className="font-body text-[16px] text-ink-muted">
                Have an account?{" "}
                <Link href="/login" className={linkClass}>
                  Log in
                </Link>
              </p>
            ) : null}
          </EntryPanel>
        </form>
      </div>
    </main>
  );
}
