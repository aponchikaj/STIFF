"use client";

/**
 * The trading card: a player, drawn once, used for /me and /u/[handle].
 *
 * The character sprite follows role and status (player, watcher, cheater),
 * stood in a pixel frame at scale 4. A demoted or cheater status gets a
 * badge and a plain reason: a verdict must never read as a mystery. Stats
 * are Nerve (the score, never bought), coins, bought opals and rank. Hearts
 * only show when the player has them to show.
 */

import type { ReactNode } from "react";
import { Sprite } from "@/components/sprite";
import type { DemotionReason, EnrolmentRole, EnrolmentStatus } from "@/lib/api";
import { cn, formatNumber } from "@/lib/utils";

export const DEMOTION: Record<DemotionReason, string> = {
  cheating: "Marked a cheater. That is final for this season.",
  missed_daily_minimum: "A day's minimum of hand-ins was missed, so the season moved this player to the audience.",
  zero_balance: "The coin balance hit zero, so the season moved this player to the audience.",
  out_of_hearts: "All three hearts were lost, so this player became a watcher.",
};

/** The same reasons, said to the player themselves. */
export const DEMOTION_YOU: Record<DemotionReason, string> = {
  cheating: "You were marked a cheater. That is final for this season.",
  missed_daily_minimum: "You missed a day's minimum, so the season moved you to the audience.",
  zero_balance: "Your coin balance hit zero, so the season moved you to the audience.",
  out_of_hearts: "You ran out of hearts, so you became a watcher.",
};

type Look = "player" | "watcher" | "cheater";

export function lookFor(role: EnrolmentRole | null, status: EnrolmentStatus | null): Look {
  if (status === "cheater") return "cheater";
  if (role === "player" && status === "active") return "player";
  return "watcher";
}

const SPRITE = {
  player: "char_player_idle",
  watcher: "char_watcher_idle",
  cheater: "char_player_cheater",
} as const;

const FRAME = {
  player: "border-pink",
  watcher: "border-blue",
  cheater: "border-heart-dim",
} as const;

export interface TradingCardProps {
  handle: string;
  role: EnrolmentRole | null;
  status: EnrolmentStatus | null;
  nerve: number | null;
  coins?: number | null;
  opals?: number | null;
  hearts?: { remaining: number; total: number } | null;
  rank?: number | null;
  rankTotal?: number | null;
  /** Plain-language reason for a demotion or cheater status. */
  reason?: string | null;
  /** Under the handle: season, join year, links. */
  subtitle?: ReactNode;
  /** Below the stats: the one thing to do next. */
  children?: ReactNode;
}

export function TradingCard({
  handle,
  role,
  status,
  nerve,
  coins,
  opals,
  hearts,
  rank,
  rankTotal,
  reason,
  subtitle,
  children,
}: TradingCardProps) {
  const look = lookFor(role, status);
  const roleWord = role === null && status === null ? "No side yet" : look === "cheater" ? "Cheater" : look === "player" ? "Player" : "Watcher";

  return (
    <article
      aria-label={`${handle}, ${roleWord}`}
      className={cn("border-2 bg-surface-2 frame-step", FRAME[look])}
    >
      <div className="flex gap-3 p-3">
        <div className="shrink-0 self-start border-2 border-surface-3 bg-surface p-2 frame-step">
          <Sprite name={SPRITE[look]} scale={4} />
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-surface-3 px-2 py-0.5 font-pixel text-[16px] uppercase leading-4 tracking-[0.04em] text-ink frame-step">
              {roleWord}
            </span>
            {status === "cheater" ? (
              <span className="bg-heart-dim px-2 py-0.5 font-pixel text-[16px] uppercase leading-4 tracking-[0.04em] text-ink frame-step">
                Cheater
              </span>
            ) : status === "demoted" ? (
              <span className="bg-caution px-2 py-0.5 font-pixel text-[16px] uppercase leading-4 tracking-[0.04em] text-void frame-step">
                Demoted
              </span>
            ) : null}
          </div>

          <h1
            className={cn(
              "max-w-full font-display text-[clamp(28px,9vw,40px)] uppercase leading-[1.05] [overflow-wrap:anywhere]",
              look === "cheater" ? "text-ink-muted" : "text-ink",
            )}
          >
            @{handle}
          </h1>

          {subtitle ? (
            <div className="flex flex-col gap-1 font-body text-[14px] leading-[20px] text-ink-muted">
              {subtitle}
            </div>
          ) : null}
        </div>
      </div>

      {reason ? (
        <p
          className={cn(
            "mx-3 mb-3 border-2 px-3 py-2.5 font-body text-[16px] leading-[22px] text-ink",
            status === "cheater" ? "border-heart-dim bg-heart-dim/25" : "border-caution bg-caution/10",
          )}
        >
          {reason}
        </p>
      ) : null}

      <dl className="grid grid-cols-2 gap-2 px-3 pb-3">
        <Stat label="Nerve" value={nerve === null ? "-" : formatNumber(nerve)} sprite="icon_nerve" tone="text-ink" />
        {coins !== undefined ? (
          <Stat label="Coins" value={coins === null ? "-" : formatNumber(coins)} sprite="coin_spin" tone="text-coin" />
        ) : null}
        {opals !== undefined ? (
          <Stat label="Opals bought" value={opals === null ? "-" : formatNumber(opals)} sprite="icon_opal" tone="text-opal" />
        ) : null}
        {rank !== undefined ? (
          <Stat
            label={rankTotal ? `Rank of ${formatNumber(rankTotal)}` : "Rank"}
            value={rank ? `#${formatNumber(rank)}` : "-"}
            tone="text-ink"
          />
        ) : null}
      </dl>

      {hearts ? (
        <div className="flex items-center justify-between gap-3 border-t-2 border-surface-3 px-3 py-3">
          <span className="font-label text-[14px] text-ink-muted">Hearts</span>
          <span
            className="flex items-center gap-1"
            role="img"
            aria-label={`${Math.min(hearts.remaining, hearts.total)} of ${hearts.total} hearts`}
          >
            {Array.from({ length: Math.max(0, hearts.total) }, (_, i) => (
              <Sprite key={i} name={i < hearts.remaining ? "heart_full" : "heart_empty"} scale={2} />
            ))}
          </span>
        </div>
      ) : null}

      {children ? <div className="flex flex-col gap-2 border-t-2 border-surface-3 p-3">{children}</div> : null}
    </article>
  );
}

function Stat({
  label,
  value,
  sprite,
  tone,
}: {
  label: string;
  value: string;
  sprite?: "icon_nerve" | "coin_spin" | "icon_opal";
  tone: string;
}) {
  return (
    <div className="flex flex-col gap-1 bg-surface px-3 py-2.5 frame-step">
      <dt className="font-label text-[14px] leading-4 text-ink-muted">{label}</dt>
      <dd className="flex items-center gap-2">
        {sprite ? <Sprite name={sprite} scale={1} /> : null}
        <span className={cn("font-display text-[32px] leading-none tabular-nums", tone)}>{value}</span>
      </dd>
    </div>
  );
}
