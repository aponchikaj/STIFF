"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { PlayerAvatar, useSecondsUntil } from "@/components/feed-task";
import { Sprite } from "@/components/sprite";
import { Loading, Screen } from "@/components/ui";
import type { VotableItem, VoteValue } from "@/lib/api";
import { useChromeInsets } from "@/lib/reel-state";
import {
  useAuthState,
  useDashboard,
  useOpenVotes,
  useRules,
  useVote,
} from "@/lib/queries";
import { cn, formatClock } from "@/lib/utils";

/**
 * `/vote` - the judge's booth.
 *
 * Watchers only (enforced server-side). One hand-in at a time: the proof,
 * the dare, the window clock, and two thumb-sized buttons at the bottom.
 * The tallies stay hidden until you have voted, so the first call is your
 * own and not a popularity echo. Votes can be changed until the window
 * shuts, so after voting both buttons stay and the other one reads CHANGE.
 */
export default function VotePage() {
  const auth = useAuthState();
  const dashboard = useDashboard({ enabled: auth.isSignedIn });
  const votes = useOpenVotes();
  const rules = useRules();

  if (auth.isLoading || !auth.isResolved || (auth.isSignedIn && dashboard.isLoading)) {
    return (
      <Screen width="sm">
        <Loading label="OPENING THE BOOTH" />
      </Screen>
    );
  }

  if (!auth.isSignedIn) {
    return (
      <Message
        sprite="char_watcher_idle"
        title="Sign in to judge"
        action={{ href: "/login?next=%2Fvote", label: "Sign in" }}
      >
        Watchers vote on every hand-in and earn coins for correct calls. Sign
        in as a watcher to take a booth. You can read the feed without an account.
      </Message>
    );
  }

  const enrolment = dashboard.data?.enrolment;
  const role = enrolment?.role ?? dashboard.data?.rememberedRole ?? null;

  if (role === "player") {
    return (
      <Message
        sprite="char_player_idle"
        title="Players do not vote"
        action={{ href: "/play", label: "Back to your dare" }}
      >
        Your opinion of someone else&rsquo;s hand-in is not evidence. The
        watchers judge; you hand in.
      </Message>
    );
  }

  if (role === null) {
    return (
      <Message
        sprite="char_watcher_idle"
        title="Not a watcher yet"
        action={{ href: "/join", label: "Choose your side" }}
      >
        Only watchers can vote. Pick the watcher side to take a booth.
      </Message>
    );
  }

  const reward = rules.data?.voting.rewardCoins;
  const cooldown = rules.data?.voting.cooldownHours;
  const windowHours = rules.data?.voting.windowHours ?? 3;

  if (votes.isLoading) {
    return (
      <Screen width="sm">
        <Loading label="FINDING OPEN VOTES" />
      </Screen>
    );
  }

  if (votes.isError) {
    return (
      <Message
        sprite="heart_break"
        title="The booth is dark"
        action={{ onClick: () => void votes.refetch(), label: "Try again" }}
      >
        The open hand-ins did not load. Check your connection, then try again.
      </Message>
    );
  }

  const items = votes.data ?? [];

  if (items.length === 0) {
    return (
      <Message
        sprite="icon_eye"
        title="Nothing to judge"
        action={{ href: "/feed", label: "Watch the feed" }}
      >
        Voting windows open when hand-ins land and stay open for {windowHours}{" "}
        hours. Check back soon.
      </Message>
    );
  }

  return (
    <Booth
      items={items}
      reward={reward ? `${reward.min}-${reward.max}` : null}
      cooldownHours={cooldown ?? null}
    />
  );
}

/* ================================================================ booth */

function Booth({
  items,
  reward,
  cooldownHours,
}: {
  items: VotableItem[];
  reward: string | null;
  cooldownHours: number | null;
}) {
  const vote = useVote();
  const insets = useChromeInsets();

  // Which hand-in is on the table. `null` means "the first one left to vote on".
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [cooldownEnd, setCooldownEnd] = useState<string | null>(null);

  const remaining = useMemo(() => items.filter((i) => i.myVote === null), [items]);
  const current =
    items.find((i) => i.id === currentId) ??
    remaining.find((i) => !skipped.includes(i.id)) ??
    remaining[0] ??
    null;

  const cooldownLeft = useSecondsUntil(cooldownEnd);
  const onCooldown = cooldownLeft !== null && cooldownLeft > 0;

  const next = current
    ? (remaining.find((i) => i.id !== current.id && !skipped.includes(i.id)) ??
      remaining.find((i) => i.id !== current.id) ??
      null)
    : null;

  function call(value: VoteValue) {
    if (!current || vote.isPending || current.myVote === value) return;
    vote.mutate(
      { attemptId: current.id, value },
      {
        onSuccess: (outcome) => {
          setCurrentId(current.id);
          if (outcome.cooldownSecondsLeft > 0) {
            setCooldownEnd(new Date(Date.now() + outcome.cooldownSecondsLeft * 1000).toISOString());
          }
        },
      },
    );
  }

  function goNext() {
    if (!current) return;
    setSkipped((s) => [...s, current.id]);
    setCurrentId(next ? next.id : null);
  }

  // Left / right pick GENUINE / FAKE; Enter on a focused button works natively.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const t = event.target as HTMLElement | null;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      if (event.key === "ArrowLeft") call("yes");
      else if (event.key === "ArrowRight") call("no");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!current) {
    return (
      <Message
        sprite="icon_eye"
        title="Nothing left to judge"
        action={{ href: "/feed", label: "Watch the feed" }}
      >
        You have called every open hand-in. New ones appear as players hand in
        proof. Your calls can still change until each window shuts.
      </Message>
    );
  }

  const chosen: VoteValue | null =
    vote.isPending && vote.variables?.attemptId === current.id
      ? vote.variables.value
      : current.myVote;
  const voted = current.myVote !== null;
  const total = current.yes + current.no;
  const yesShare = total > 0 ? current.yes / total : 0.5;

  return (
    <main
      className="flex min-h-dvh flex-col"
      // room for the fixed booth bar under the content
      style={{ paddingBottom: insets.bottom + 168 }}
    >
      <Screen width="sm" className="flex flex-col gap-4 py-3">
        {/* queue + clock */}
        <div className="flex items-center gap-3">
          <PlayerAvatar cheater={false} scale={2} />
          <span className="min-w-0 flex-1 truncate font-pixel text-[14px] uppercase tracking-[0.04em] text-ink">
            @{current.player.handle}
          </span>
          <WindowClock item={current} />
        </div>

        {/* the proof, untouched, its own aspect ratio */}
        <div className="border-2 border-surface-3 bg-void">
          {current.mediaUrl ? (
            current.kind === "video" ? (
              <video
                key={current.id}
                src={current.mediaUrl}
                controls
                playsInline
                preload="metadata"
                className="mx-auto block max-h-[52dvh] w-full object-contain"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={current.id}
                src={current.mediaUrl}
                alt={current.caption ?? `Hand-in by ${current.player.handle}`}
                className="mx-auto block max-h-[52dvh] w-full object-contain"
              />
            )
          ) : (
            <div className="flex h-48 flex-col items-center justify-center gap-3">
              <Sprite name="heart_break" frame={0} scale={4} />
              <p className="font-body text-[16px] text-ink-muted">This proof could not be loaded.</p>
            </div>
          )}
        </div>

        {/* the dare: you cannot judge a hand-in without it */}
        <div className="flex flex-col gap-1 bg-surface px-3 py-3 frame-step">
          {current.task ? (
            <>
              <p className="font-body text-[18px] font-semibold leading-[24px] text-ink">
                {current.task.title}
              </p>
              <p className="font-body text-[16px] leading-[22px] text-ink-muted">
                {current.task.brief}
              </p>
            </>
          ) : (
            <p className="font-body text-[16px] text-ink-muted">
              This hand-in came in without a dare.
            </p>
          )}
          {current.caption ? (
            <p className="mt-1 font-body text-[16px] leading-[22px] text-ink">{current.caption}</p>
          ) : null}
        </div>

        {/* earning */}
        <p className="flex items-center gap-2 font-body text-[14px] leading-[20px] text-ink-muted">
          <Sprite name="coin_spin" scale={2} />
          {onCooldown ? (
            <span>
              Earning paused. Your next paid vote opens in{" "}
              <span className="tabular-nums text-coin">{formatClock(cooldownLeft ?? 0)}</span>.
              You can still vote.
            </span>
          ) : (
            <span>
              Correct calls pay {reward ?? "2-5"} coins
              {cooldownHours ? `, then a ${cooldownHours}h cooldown` : ""}.
            </span>
          )}
        </p>

        {/* the split, only once your call is in */}
        {voted ? (
          <div className="flex flex-col gap-2" aria-live="polite">
            <p className="font-pixel text-[14px] uppercase tracking-[0.04em] text-ink">
              You called it {current.myVote === "yes" ? "genuine" : "fake"}
              <span className="ml-3 text-ink-muted tabular-nums">
                {current.yes} genuine · {current.no} fake
              </span>
            </p>
            <div className="flex h-2 w-full overflow-hidden bg-surface-2">
              <div className="bg-good" style={{ width: `${yesShare * 100}%` }} />
              <div className="flex-1 bg-heart" />
            </div>
          </div>
        ) : null}

        {vote.isError ? (
          <p role="alert" className="font-body text-[16px] text-heart">
            Your vote did not go through. The window may have closed. Try again.
          </p>
        ) : null}
      </Screen>

      {/* the booth bar */}
      <div
        className="fixed inset-x-0 z-30 bg-surface"
        style={{ bottom: insets.bottom, paddingBottom: "max(8px, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto flex w-full max-w-md flex-col gap-2 border-t-2 border-surface-3 px-4 pt-3">
          {voted ? (
            next ? (
              <button
                type="button"
                onClick={goNext}
                className="flex min-h-11 items-center justify-center gap-2 bg-pink font-pixel text-[16px] uppercase tracking-[0.04em] text-ink frame-step hover:bg-pink-soft"
              >
                Next hand-in ({remaining.length - 1 > 0 ? remaining.length - 1 : 1} left)
                <span aria-hidden>▶</span>
              </button>
            ) : (
              <Link
                href="/feed"
                className="flex min-h-11 items-center justify-center gap-2 bg-surface-2 font-pixel text-[16px] uppercase tracking-[0.04em] text-ink frame-step hover:bg-surface-3"
              >
                Queue clear. Watch the feed
              </Link>
            )
          ) : remaining.length > 1 ? (
            <button
              type="button"
              onClick={goNext}
              className="min-h-11 self-center px-3 font-pixel text-[12px] uppercase tracking-[0.04em] text-ink-muted hover:text-ink"
            >
              Skip for now ({remaining.length - 1} more)
            </button>
          ) : null}

          <div className="flex gap-3" role="group" aria-label="Your call">
            <CallButton
              tone="good"
              label="Genuine"
              sprite="fx_approve"
              state={chosen === "yes" ? "chosen" : voted ? "change" : "open"}
              busy={vote.isPending && vote.variables?.value === "yes"}
              onClick={() => call("yes")}
            />
            <CallButton
              tone="fake"
              label="Fake"
              sprite="fx_fail"
              state={chosen === "no" ? "chosen" : voted ? "change" : "open"}
              busy={vote.isPending && vote.variables?.value === "no"}
              onClick={() => call("no")}
            />
          </div>
          <p className="hidden text-center font-body text-[12px] text-ink-faint md:block">
            Left arrow: genuine. Right arrow: fake.
          </p>
        </div>
      </div>
    </main>
  );
}

function CallButton({
  tone,
  label,
  sprite,
  state,
  busy,
  onClick,
}: {
  tone: "good" | "fake";
  label: string;
  sprite: "fx_approve" | "fx_fail";
  state: "open" | "chosen" | "change";
  busy: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-pressed={state === "chosen"}
      className={cn(
        "flex min-h-16 flex-1 items-center justify-center gap-3 border-2 px-2 font-pixel uppercase tracking-[0.04em] frame-step transition-colors disabled:opacity-60",
        tone === "good"
          ? "border-good bg-good text-void hover:bg-good-pale"
          : "border-heart bg-heart text-ink hover:bg-heart-dim",
        state === "change" && "opacity-75",
        state === "chosen" && "outline outline-2 outline-offset-2 outline-ink",
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center bg-surface">
        <Sprite name={sprite} frame={0} scale={1} />
      </span>
      <span className="flex flex-col items-start leading-none">
        <span className="text-[20px]">{label}</span>
        <span className="mt-1 text-[12px]">
          {state === "chosen" ? "Your call" : state === "change" ? "Change vote" : ""}
        </span>
      </span>
    </button>
  );
}

function WindowClock({ item }: { item: VotableItem }) {
  const left = useSecondsUntil(item.votingEndsAt);
  const secs = left ?? item.secondsLeft;
  const low = secs <= 300;
  return (
    <span
      className={cn(
        "inline-flex min-h-7 shrink-0 items-center gap-1.5 border-2 bg-surface px-2 font-pixel text-[14px] tabular-nums frame-step",
        low ? "border-coin text-coin" : "border-blue text-cyan",
      )}
      aria-label={secs > 0 ? `${formatClock(secs)} left to vote` : "Voting closed"}
    >
      <Sprite name="icon_clock" scale={1} />
      {secs > 0 ? formatClock(secs) : "Closed"}
    </span>
  );
}

/* ============================================================== messages */

function Message({
  sprite,
  title,
  children,
  action,
}: {
  sprite: "char_watcher_idle" | "char_player_idle" | "heart_break" | "icon_eye";
  title: string;
  children: ReactNode;
  action: { label: string; href?: string; onClick?: () => void };
}) {
  const cls =
    "inline-flex min-h-14 items-center justify-center bg-pink px-6 font-pixel text-[16px] uppercase tracking-[0.04em] text-ink frame-step hover:bg-pink-soft";
  return (
    <main className="flex min-h-[70dvh] items-center">
      <Screen width="sm" className="flex flex-col items-center gap-5 py-10 text-center">
        <Sprite name={sprite} frame={0} scale={sprite.startsWith("char_") ? 4 : 5} />
        <h1 className="font-display text-[28px] uppercase leading-none text-ink">{title}</h1>
        <p className="max-w-xs font-body text-[16px] leading-[22px] text-ink-muted">{children}</p>
        {action.href ? (
          <Link href={action.href} className={cls}>
            {action.label}
          </Link>
        ) : (
          <button type="button" onClick={action.onClick} className={cls}>
            {action.label}
          </button>
        )}
      </Screen>
    </main>
  );
}
