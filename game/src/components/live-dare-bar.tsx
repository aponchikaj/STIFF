"use client";

/**
 * The live-dare bar: pinned above the tab bar on every in-game screen while a
 * dare's clock is running. Clock, hearts and a CAPTURE link to /play, where
 * the hand-in lives. Renders nothing otherwise.
 *
 * Urgent (under 60s, or under 10% of the clock) swaps the border to danger.
 * It never blinks: a steady colour change is the whole signal.
 */

import Link from "next/link";
import { SpriteHearts } from "./nav";
import { Sprite } from "./sprite";
import { useCountdown } from "@/lib/hooks";
import { useAuthState, useCurrentAssignment, useDashboard } from "@/lib/queries";
import { cn, formatClock } from "@/lib/utils";

export function LiveDareBar() {
  const { isSignedIn } = useAuthState();
  const { data } = useDashboard({ enabled: isSignedIn });
  // The assignment query would 401 for a visitor and is pointless for a
  // watcher, so the part that calls it only mounts for a signed-in player.
  if (!isSignedIn || data?.enrolment?.role !== "player") return null;
  return (
    <Running
      heartsRemaining={data.enrolment.heartsRemaining}
      heartsTotal={data.enrolment.heartsTotal}
    />
  );
}

function Running({
  heartsRemaining,
  heartsTotal,
}: {
  heartsRemaining: number;
  heartsTotal: number;
}) {
  const { data: assignment } = useCurrentAssignment();
  const expiresAt = assignment?.status === "accepted" ? assignment.expiresAt : null;
  const seconds = useCountdown(expiresAt);

  if (!assignment || !expiresAt || seconds <= 0) return null;

  const urgent = seconds < 60 || seconds < assignment.clockMinutes * 60 * 0.1;

  return (
    <div
      role="region"
      aria-label="Dare in progress"
      className="px-2 pb-5 pt-2 md:pb-3"
    >
      <div
        className={cn(
          "frame-step mx-auto flex min-h-12 w-full max-w-[560px] items-center justify-between gap-3 border-2 bg-surface px-3",
          urgent ? "border-danger" : "border-surface-3",
        )}
      >
        <span className="flex items-center gap-2">
          <Sprite name="icon_clock" scale={2} />
          <span
            className={cn(
              "font-display text-[28px] leading-none tabular-nums",
              urgent ? "text-danger" : "text-ink",
            )}
          >
            {formatClock(seconds)}
          </span>
          <span className="sr-only">left on your dare</span>
        </span>
        <SpriteHearts remaining={heartsRemaining} total={heartsTotal} scale={1} />
        <Link
          href="/play"
          className="frame-step flex min-h-11 items-center gap-2 border-2 border-pink-pale bg-pink px-4 font-pixel text-[17px] uppercase leading-none tracking-[0.04em] text-void outline-none transition-colors duration-150 ease-out hover:bg-pink-soft focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-void"
        >
          <Sprite name="icon_camera" scale={1} />
          Capture
        </Link>
      </div>
    </div>
  );
}
