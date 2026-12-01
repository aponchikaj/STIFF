"use client";

/**
 * What a hand-in is proof *of*, on the feed and the post page.
 *
 * Without it a clip is just a stranger doing something odd; with it, it is
 * a dare met or missed — and a watcher deciding whether it passes needs the
 * same brief and checklist the player was given. So every post leads with
 * the task's title, then the brief, then (one tap away on the feed, open on
 * the post page) what the watchers check, and the prize the player is
 * playing for.
 */

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useId, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/icon";
import { Sprite } from "@/components/sprite";
import { Label } from "@/components/ui";
import type { FeedTask, SeasonDay } from "@/lib/api";
import { useRules } from "@/lib/queries";
import { cn, formatClock, formatCompact } from "@/lib/utils";

/* ============================================================ HUD parts */

/* One shared one-second clock for every countdown on screen. */
const tickers = new Set<() => void>();
let tickTimer: number | undefined;
let tickNow = 0;

function subscribeTick(fn: () => void) {
  tickers.add(fn);
  if (tickers.size === 1) {
    tickTimer = window.setInterval(() => {
      tickNow = Math.floor(Date.now() / 1000);
      tickers.forEach((t) => t());
    }, 1000);
  }
  tickNow = Math.floor(Date.now() / 1000);
  return () => {
    tickers.delete(fn);
    if (tickers.size === 0) window.clearInterval(tickTimer);
  };
}
const tickSnapshot = () => tickNow;
const tickServer = () => 0;

/**
 * Seconds left in the voting window of a hand-in, or null while unknown
 * (server render, rules not loaded). The feed API sends no `votingEndsAt`,
 * so the window is `publishedAt` + the rules' `windowHours`.
 */
export function useWindowLeft(publishedAt: string): number | null {
  const now = useSyncExternalStore(subscribeTick, tickSnapshot, tickServer);
  const rules = useRules();
  const hours = rules.data?.voting.windowHours;
  const start = new Date(publishedAt).getTime();
  if (!now || hours === undefined || Number.isNaN(start)) return null;
  return Math.max(0, Math.floor(start / 1000 + hours * 3600 - now));
}

/** Seconds until an ISO time, ticking each second; null while unknown. */
export function useSecondsUntil(endIso: string | null | undefined): number | null {
  const now = useSyncExternalStore(subscribeTick, tickSnapshot, tickServer);
  if (!now || !endIso) return null;
  const end = new Date(endIso).getTime();
  if (Number.isNaN(end)) return null;
  return Math.max(0, Math.floor(end / 1000 - now));
}

export type Verdict = "approved" | "rejected";

/** Pending vote with its clock, a closed window, or the verdict when the API sends one. */
export function VerdictChip({
  publishedAt,
  verdict,
  className,
}: {
  publishedAt: string;
  /** Not on the feed payload yet; renders the verdict when it arrives. */
  verdict?: Verdict | null;
  className?: string;
}) {
  const left = useWindowLeft(publishedAt);
  const base =
    "inline-flex min-h-7 items-center gap-1.5 border-2 bg-surface px-2 font-pixel text-[12px] uppercase leading-4 tracking-[0.04em] tabular-nums frame-step";

  if (verdict === "approved") {
    return (
      <span className={cn(base, "border-good text-good", className)}>
        <Sprite name="fx_approve" scale={1} />
        Approved
      </span>
    );
  }
  if (verdict === "rejected") {
    return (
      <span className={cn(base, "border-heart text-heart", className)}>
        <Sprite name="fx_fail" scale={1} />
        Rejected
      </span>
    );
  }
  if (left === null) return <span className={cn(base, "border-surface-3 text-ink-faint", className)}>Vote</span>;
  if (left > 0) {
    return (
      <span
        className={cn(base, "border-blue text-cyan", className)}
        aria-label={`Watchers are voting, ${formatClock(left)} left`}
      >
        <Sprite name="icon_clock" scale={1} />
        Voting {formatClock(left)}
      </span>
    );
  }
  return <span className={cn(base, "border-surface-3 text-ink-muted", className)}>Vote closed</span>;
}

/** The player's sprite: idle frame, or the cheater's swap. */
export function PlayerAvatar({ cheater, scale = 2 }: { cheater: boolean; scale?: number }) {
  return (
    <Sprite
      name={cheater ? "char_player_cheater" : "char_player_idle"}
      frame={0}
      scale={scale}
    />
  );
}

/**
 * Likes. Signed out, `likedByMe` is unknown, so it is a prompt to sign in
 * rather than an empty heart that claims "not liked".
 */
export function LikeButton({
  count,
  likedByMe,
  signedIn,
  returnTo,
  onToggle,
}: {
  count: number;
  likedByMe: boolean | null;
  signedIn: boolean;
  returnTo: string;
  onToggle: () => void;
}) {
  const cls =
    "inline-flex min-h-11 min-w-11 items-center gap-2 px-2 font-pixel text-[14px] tabular-nums text-ink transition-colors hover:text-pink-soft";
  if (!signedIn || likedByMe === null) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(returnTo)}`}
        className={cls}
        aria-label={`${count} likes. Sign in to like`}
      >
        <Sprite name="heart_empty" scale={2} className="opacity-60" />
        {formatCompact(count)}
        <span className="text-[12px] uppercase tracking-[0.04em] text-ink-muted">Sign in to like</span>
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={likedByMe}
      aria-label={`${likedByMe ? "Unlike" : "Like"}, ${count} likes`}
      className={cls}
    >
      <Sprite name={likedByMe ? "heart_full" : "heart_empty"} scale={2} />
      {formatCompact(count)}
    </button>
  );
}

const OPAL: Record<SeasonDay, string> = { 1: "001", 2: "002", 3: "003" };

/** Above the media: what was dared, in the display face. */
export function FeedTaskTitle({
  task,
  day,
  size = "md",
}: {
  task: FeedTask;
  day: SeasonDay;
  size?: "md" | "lg";
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Label>Opal {OPAL[day]}</Label>
        <span aria-hidden className="size-1 bg-surface-3" />
        <Label tone="muted">{task.mode === "team" ? "Team task" : "Solo task"}</Label>
      </div>
      <h2
        className={cn(
          "font-display uppercase text-ink text-balance",
          size === "lg"
            ? "text-[clamp(22px,6vw,36px)] leading-[1.05]"
            : "text-[clamp(17px,4.6vw,24px)] leading-[1.1]",
        )}
      >
        {task.title}
      </h2>
    </div>
  );
}

/**
 * Under the media: the brief, then the checklist and the prize. On the
 * feed the checklist folds away behind one line so the scroll stays a
 * scroll; on the post page it is open.
 */
export function FeedTaskDetails({
  task,
  defaultOpen = false,
}: {
  task: FeedTask;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  const hasChecklist = task.criteria.length > 0;

  return (
    <div className="flex flex-col gap-3">
      <p className="font-body text-[16px] leading-[22px] text-ink-muted">{task.brief}</p>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        {hasChecklist ? (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={panelId}
            className="group inline-flex min-h-11 items-center gap-2 font-pixel text-[12px] uppercase tracking-[0.04em] text-cyan transition-colors hover:text-ink"
          >
            <span
              aria-hidden
              className={cn("inline-block transition-transform duration-200", open && "rotate-90")}
            >
              ▶
            </span>
            {open ? "Hide the checklist" : "What the watchers check"}
          </button>
        ) : (
          <span />
        )}

        {/* The prize, in one line: what this was worth to the player. */}
        <span className="inline-flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <Icon name="star" size="xs" glow />
            <span className="font-pixel text-[12px] tabular-nums text-cyan">
              +{task.rewardNerve}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Icon name="opal" size="xs" glow="coin" />
            <span className="font-pixel text-[12px] tabular-nums text-coin">
              +{task.rewardCoins}
            </span>
          </span>
        </span>
      </div>

      <AnimatePresence initial={false}>
        {open && hasChecklist ? (
          <motion.ul
            id={panelId}
            key="checklist"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col gap-2 overflow-hidden"
          >
            {task.criteria.map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <span aria-hidden className="mt-[3px] font-pixel text-[12px] text-cyan">
                  ■
                </span>
                <span className="font-body text-[14px] leading-[20px] text-ink-muted">
                  {line}
                </span>
              </li>
            ))}
          </motion.ul>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
