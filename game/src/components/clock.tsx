"use client";

import { useCountdown } from "@/lib/hooks";
import { cn, formatClock } from "@/lib/utils";
import { Label } from "./ui";

/**
 * The countdown on an accepted task.
 *
 * Three bands, because a clock that looks the same at 28:00 and at 00:20
 * tells you nothing:
 *
 *   > 5 min   ice, steady.
 *   <= 5 min  coin yellow.
 *   <= 60 sec heart red, steady. No pulse, no strobe: urgency is colour and
 *             the label, so it is identical with or without reduced motion.
 *
 * Big Jersey digits, tabular, in a fixed-width box so the layout never
 * shifts as digits change. Time comes from `useCountdown`, derived from the
 * server's `expiresAt`, so a backgrounded phone wakes up correct.
 */
export function Clock({
  expiresAt,
  onExpire,
  size = "lg",
  label = "Time left",
}: {
  expiresAt: string | null | undefined;
  onExpire?: () => void;
  size?: "md" | "lg" | "xl";
  label?: string;
}) {
  const seconds = useCountdown(expiresAt, onExpire);

  const critical = seconds <= 60;
  const warning = !critical && seconds <= 300;
  const dead = seconds === 0;

  const tone = dead
    ? "text-ink-faint"
    : critical
      ? "text-heart"
      : warning
        ? "text-coin"
        : "text-ink";

  const sizes = {
    md: "text-[40px] leading-10",
    lg: "text-[clamp(64px,19vw,96px)] leading-[1]",
    xl: "text-[clamp(80px,26vw,128px)] leading-[1]",
  } as const;

  return (
    <div className="flex flex-col items-center gap-2">
      <Label tone={critical ? "heart" : "muted"}>{dead ? "Time up" : label}</Label>

      <span
        className={cn(
          "font-display tabular-nums transition-colors duration-300",
          sizes[size],
          tone,
        )}
      >
        {formatClock(seconds)}
      </span>
    </div>
  );
}

/**
 * A thin horizontal gauge for the same number.
 *
 * Used where a full clock would dominate. Drains left to right and takes the
 * same three colour bands as `Clock`, so the two always agree at a glance.
 */
export function ClockBar({
  expiresAt,
  totalSeconds,
  className,
}: {
  expiresAt: string | null | undefined;
  /** The full clock in seconds, so the bar knows what "full" is. */
  totalSeconds: number;
  className?: string;
}) {
  const seconds = useCountdown(expiresAt);
  const fraction = totalSeconds > 0 ? Math.min(1, seconds / totalSeconds) : 0;

  const critical = seconds <= 60;
  const warning = !critical && seconds <= 300;

  return (
    <div className={cn("flex w-full items-center gap-3", className)}>
      <div className="relative h-1 flex-1 bg-surface-2">
        <div
          className={cn(
            "absolute inset-y-0 left-0 transition-[width] duration-300 ease-linear",
            critical ? "bg-heart" : warning ? "bg-coin" : "bg-cyan",
          )}
          style={{ width: `${fraction * 100}%` }}
        />
      </div>
      <span
        className={cn(
          "shrink-0 font-display text-[20px] leading-5 tabular-nums",
          critical ? "text-heart" : warning ? "text-coin" : "text-ink",
        )}
      >
        {formatClock(seconds)}
      </span>
    </div>
  );
}
