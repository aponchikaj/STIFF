"use client";

/**
 * The pixel pieces the play screens share: the opal sprite in its three
 * states, a padlock and a chain drawn on the pixel grid, the stepped panel
 * frame, the action button and the heart row.
 *
 * Everything here is flat and solid. Glow sits on a parent, the clipped
 * corners on a child (`clip-path` would cut a glow off the same element).
 */

import Link from "next/link";
import type { ReactNode } from "react";
import { Sprite } from "@/components/sprite";
import type { OpalState, SeasonDay } from "@/lib/api";
import { cn } from "@/lib/utils";

/* ================================================================ frames */

type FrameTone = "plain" | "pink" | "danger" | "info" | "dim";

const EDGE: Record<FrameTone, string> = {
  plain: "bg-surface-3",
  pink: "bg-pink",
  danger: "bg-heart",
  info: "bg-blue-deep",
  dim: "bg-surface-2",
};

const GLOW: Record<FrameTone, string> = {
  plain: "",
  pink: "[filter:drop-shadow(0_0_6px_var(--color-pink-deep))]",
  danger: "[filter:drop-shadow(0_0_6px_var(--color-heart-dim))]",
  info: "",
  dim: "",
};

/** A solid panel with stepped corners and a 2px edge in the tone's colour. */
export function StepFrame({
  tone = "plain",
  className,
  innerClassName,
  children,
}: {
  tone?: FrameTone;
  className?: string;
  innerClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("w-full", GLOW[tone], className)}>
      <div className={cn("frame-step p-0.5", EDGE[tone])}>
        <div className={cn("frame-step bg-surface p-4", innerClassName)}>{children}</div>
      </div>
    </div>
  );
}

/* ================================================================ button */

/**
 * The play screens' action button. Pink is the one action on a screen;
 * `secondary` is the quiet answer beside it; `danger` is the costly one.
 * Always at least 48px tall.
 */
export function ActionButton({
  variant = "primary",
  href,
  onClick,
  disabled = false,
  loading = false,
  loadingLabel = "WORKING",
  children,
  note,
  className,
}: {
  variant?: "primary" | "secondary" | "danger";
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  children: ReactNode;
  /** A short line under the label: what pressing it does. */
  note?: string;
  className?: string;
}) {
  const primary = variant === "primary";
  const inert = disabled || loading;

  const root = cn(
    "group relative block w-full select-none text-center font-pixel uppercase tracking-[0.04em]",
    "transition-transform duration-100 active:translate-y-px",
    "outline-offset-2 focus-visible:outline-2 focus-visible:outline-opal",
    primary && "[filter:drop-shadow(0_0_8px_var(--color-pink-deep))]",
    disabled && "pointer-events-none opacity-40",
    loading && "pointer-events-none",
    className,
  );

  const body = (
    <span
      className={cn(
        "frame-step block p-0.5",
        primary ? "bg-pink-soft" : variant === "danger" ? "bg-heart" : "bg-blue",
      )}
    >
      <span
        className={cn(
          "frame-step flex min-h-12 flex-col items-center justify-center gap-0.5 px-4 py-2",
          primary
            ? "bg-pink text-void group-hover:bg-pink-soft"
            : "bg-surface text-ink group-hover:bg-surface-2",
        )}
      >
        <span className={cn(primary ? "text-[22px]" : "text-[18px]", "leading-6")}>
          {loading ? (
            <>
              {loadingLabel}
              <span className="animate-[blink_0.7s_steps(2,end)_infinite]"> ▮</span>
            </>
          ) : (
            children
          )}
        </span>
        {note ? (
          <span
            className={cn(
              "font-body text-[14px] normal-case leading-[18px] tracking-normal",
              primary ? "text-void" : "text-ink-muted",
            )}
          >
            {note}
          </span>
        ) : null}
      </span>
    </span>
  );

  if (href && !inert) {
    return (
      <Link href={href} className={root}>
        {body}
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={inert}
      aria-busy={loading || undefined}
      className={root}
    >
      {body}
    </button>
  );
}

/* ================================================================ hearts */

/** Hearts as sprites: full for the ones left, empty for the ones lost. */
export function HeartsRow({
  remaining,
  total = 3,
  scale = 2,
}: {
  remaining: number;
  total?: number;
  scale?: number;
}) {
  const left = Math.min(Math.max(0, remaining), total);
  return (
    <span
      role="img"
      aria-label={`${left} of ${total} hearts`}
      className="inline-flex items-center gap-1"
    >
      {Array.from({ length: total }, (_, i) => (
        <Sprite key={i} name={i < left ? "heart_full" : "heart_empty"} scale={scale} />
      ))}
    </span>
  );
}

/* ================================================================ padlock */

/** A padlock on a 10 x 12 pixel grid. Colour comes from `currentColor`. */
export function PixelPadlock({ scale = 3, className }: { scale?: number; className?: string }) {
  return (
    <svg
      aria-hidden
      width={10 * scale}
      height={12 * scale}
      viewBox="0 0 10 12"
      shapeRendering="crispEdges"
      className={cn("block", className)}
    >
      <rect x="3" y="0" width="4" height="2" fill="currentColor" />
      <rect x="2" y="1" width="2" height="5" fill="currentColor" />
      <rect x="6" y="1" width="2" height="5" fill="currentColor" />
      <rect x="0" y="5" width="10" height="7" fill="currentColor" />
      <rect x="4" y="7" width="2" height="2" className="fill-surface" />
      <rect x="4" y="9" width="2" height="1" className="fill-surface" />
    </svg>
  );
}

/** A short chain of five links, for an opal that is not open yet. */
export function PixelChain({ scale = 4, className }: { scale?: number; className?: string }) {
  return (
    <svg
      aria-hidden
      width={21 * scale}
      height={5 * scale}
      viewBox="0 0 21 5"
      shapeRendering="crispEdges"
      className={cn("block", className)}
    >
      {[0, 4, 8, 12, 16].map((x) => (
        <rect
          key={x}
          x={x + 0.5}
          y="0.5"
          width="4"
          height="4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        />
      ))}
    </svg>
  );
}

/* ================================================================== opal */

/**
 * One opal in its state.
 *
 *   open    the spinning stone
 *   locked  frame 0, dimmed, chained and padlocked
 *   closed  frame 0, dimmer still, padlocked, no chain: it is over
 */
export function OpalStageArt({
  state,
  scale = 3,
  className,
}: {
  state: OpalState;
  scale?: number;
  className?: string;
}) {
  const open = state === "open";
  return (
    <span
      aria-hidden
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: 24 * scale, height: 24 * scale }}
    >
      <Sprite
        name="opal_spin"
        scale={scale}
        frame={open ? undefined : 0}
        className={cn(state === "locked" && "opacity-50", state === "closed" && "opacity-25")}
      />
      {state === "locked" ? (
        <>
          <span className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center text-blue">
            <PixelChain scale={Math.max(1, scale - 1)} />
          </span>
          <span className="absolute -bottom-1 -right-1 text-blue">
            <PixelPadlock scale={Math.max(2, scale - 1)} />
          </span>
        </>
      ) : null}
      {state === "closed" ? (
        <span className="absolute inset-0 flex items-center justify-center text-ink-faint">
          <PixelPadlock scale={Math.max(2, scale - 1)} />
        </span>
      ) : null}
    </span>
  );
}

/** What each opal's number means, in plain words. */
export const TIER_LINE: Record<SeasonDay, string> = {
  1: "Easy dares",
  2: "Medium dares",
  3: "Hard dares",
};
