"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef } from "react";
import { ActionButton, HeartsRow, OpalStageArt, StepFrame, TIER_LINE } from "@/components/opal/opal-art";
import { Body, Display } from "@/components/ui";
import type { Season } from "@/lib/api";
import { opalsAt, splitDuration, type OpalView } from "@/lib/opal-clock";
import type { DemoMode } from "@/lib/opal-demo";
import { cn } from "@/lib/utils";
import {
  opalHref,
  usePlaySeason,
  Waiting,
  type DashboardQuery,
} from "./shared";

/**
 * `/play` is the stage select: the three opals of the season in a row.
 *
 *   locked  dimmed, chained and padlocked, with the time it opens
 *   open    the stone spinning in a pink frame, with the time it closes
 *   closed  sealed and dim
 *
 * Which is which is computed here from the windows and the server's clock
 * (`opalsAt`), so 001 opens at 00:00 on a screen nobody touched. The server
 * agrees: a draw for any opal but the open one is refused there too.
 */
export default function PlayPage() {
  // `useSearchParams` needs a boundary, or the whole route renders client-only.
  return (
    <Suspense fallback={<Waiting />}>
      <PlayScreen />
    </Suspense>
  );
}

function PlayScreen() {
  const { season, now, dashboard, demo, loading } = usePlaySeason();
  if (loading) return <Waiting />;
  return <Stages season={season} now={now} dashboard={dashboard} demo={demo} />;
}

function Stages({
  season,
  now,
  dashboard,
  demo,
}: {
  season: Season | null;
  now: number | null;
  dashboard: DashboardQuery;
  demo: DemoMode | null;
}) {
  const opals = opalsAt(season, now);
  const open = opals.find((o) => o.state === "open") ?? null;

  // Keep the season fresh across a flip: its status moves to `running` on
  // the server within the minute, and the dashboard's counts reset by day.
  const { refetch } = dashboard;
  const stateKey = opals.map((o) => o.state).join(",");
  const firstKey = useRef(stateKey);
  useEffect(() => {
    if (firstKey.current === stateKey) return;
    firstKey.current = stateKey;
    void refetch();
  }, [stateKey, refetch]);

  const enrolment = dashboard.data?.enrolment ?? null;
  const watcher = enrolment?.role === "watcher";
  const player = enrolment && !watcher ? enrolment : null;

  return (
    <main className="mx-auto flex w-full max-w-[560px] flex-col gap-6 px-4 pb-32 pt-6">
      <header className="flex flex-col gap-2">
        <h1 className="m-0">
          <Display size="title">Choose a stage</Display>
        </h1>
        <Body size="md" className="max-w-[44ch] text-ink-muted">
          {open
            ? `Opal ${open.name} is open. Its dares are ${TIER_LINE[open.day].split(" ")[0].toLowerCase()}.`
            : "Only the open opal deals dares. Each one is open for 24 hours."}
        </Body>
      </header>

      {!season ? (
        <StepFrame tone="dim">
          <Body size="md">
            No season yet. When one is announced, the opals show here with the
            time each one opens.
          </Body>
        </StepFrame>
      ) : null}

      <ul className="grid list-none grid-cols-1 gap-3 p-0 min-[480px]:grid-cols-3">
        {opals.map((opal) => (
          <li key={opal.day}>
            <StageCard opal={opal} now={now} demo={demo} />
          </li>
        ))}
      </ul>

      {player ? (
        <div className="flex items-center justify-between gap-4">
          <span className="font-pixel text-[16px] uppercase tracking-[0.04em] text-ink-muted">
            Your hearts
          </span>
          <HeartsRow remaining={player.heartsRemaining} />
        </div>
      ) : null}

      {watcher ? (
        <StepFrame tone="info">
          <div className="flex flex-col gap-3">
            <Body size="md" className="text-ink">
              You are a watcher, so you do not draw dares. You judge other
              players&rsquo; proof instead.
            </Body>
            <div className="flex flex-col gap-3 min-[400px]:flex-row">
              <ActionButton href="/vote">VOTE</ActionButton>
              <ActionButton href="/feed" variant="secondary">
                FEED
              </ActionButton>
            </div>
          </div>
        </StepFrame>
      ) : null}

      {!dashboard.data && !dashboard.isLoading && !demo ? (
        <p className="m-0 font-body text-[16px] leading-6 text-ink-muted">
          <Link href="/login" className="text-ink underline underline-offset-4">
            Sign in
          </Link>{" "}
          to take a dare.{" "}
          <Link href="/join" className="text-ink underline underline-offset-4">
            Join the game
          </Link>{" "}
          if you are new.
        </p>
      ) : null}

      {open && !watcher ? (
        <div className="sticky bottom-[var(--tabbar-h,0px)] -mx-4 bg-void/95 px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3">
          <ActionButton href={opalHref(open.day, demo)}>{`ENTER OPAL ${open.name}`}</ActionButton>
        </div>
      ) : null}
    </main>
  );
}

/* ============================================================ one stage */

function StageCard({
  opal,
  now,
  demo,
}: {
  opal: OpalView;
  now: number | null;
  demo: DemoMode | null;
}) {
  const open = opal.state === "open";
  const closed = opal.state === "closed";

  const word = open ? "OPEN" : closed ? "CLOSED" : "LOCKED";
  const when =
    open && opal.closesAt !== null && now !== null
      ? `closes in ${hhmm(opal.closesAt - now)}`
      : opal.state === "locked"
        ? opal.opensAt !== null && now !== null
          ? `Opens in ${short(opal.opensAt - now)}`
          : "Date to come"
        : null;

  const inner = (
    <StepFrame
      tone={open ? "pink" : "dim"}
      innerClassName="p-3 min-[480px]:py-5"
      className={cn(!open && "opacity-90")}
    >
      <div className="flex items-center gap-4 min-[480px]:flex-col min-[480px]:gap-3 min-[480px]:text-center">
        <OpalStageArt state={opal.state} scale={3} />
        <div className="flex min-w-0 flex-col gap-1">
          <span
            className={cn(
              "font-display text-[44px] leading-none",
              open ? "text-ink" : closed ? "text-ink-faint" : "text-ink-muted",
            )}
          >
            {opal.name}
          </span>
          <span
            className={cn(
              "font-pixel text-[17px] uppercase leading-5 tracking-[0.04em]",
              open ? "text-pink-soft" : "text-ink-muted",
            )}
          >
            {when ? `${word} · ${when}` : word}
          </span>
          <span className="font-body text-[14px] leading-[18px] text-ink-muted">
            {TIER_LINE[opal.day]}
          </span>
        </div>
      </div>
    </StepFrame>
  );

  const label = `Opal ${opal.name}, ${open ? "open" : closed ? "closed" : "locked"}. ${TIER_LINE[opal.day]}.`;

  return open ? (
    <Link
      href={opalHref(opal.day, demo)}
      aria-label={label}
      className="block outline-offset-2 focus-visible:outline-2 focus-visible:outline-opal"
    >
      {inner}
    </Link>
  ) : (
    <div role="group" aria-label={label}>
      {inner}
    </div>
  );
}

/* ================================================================ bits */

/** "05:12", hours and minutes, for how long an open opal has left. */
function hhmm(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 60000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** "5h 12m", "3d 4h", "43s": the short form for time until it opens. */
function short(ms: number): string {
  const { days, hours, minutes, seconds } = splitDuration(ms);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  if (minutes > 0) return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
  return `${seconds}s`;
}
