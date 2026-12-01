"use client";

/**
 * Small pieces the shop screens share: money formatting, price tags, the
 * two-step buy button, the pixel panel, and the moment after buying.
 *
 * Coins (gold, the `coin_spin` sprite) are earned and spent in the coin
 * shop. Opals (ice blue, `icon_opal`) are coin packs bought with lari. The
 * two never share a colour.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Sprite } from "@/components/sprite";
import { cn, formatAgo, formatNumber } from "@/lib/utils";

/** Pixel panel: solid surface, 2px border, stepped corners. No radius. */
export const PANEL = "border-2 border-surface-3 bg-surface-2 frame-step";

/** The action button on a link. Pink is the action colour; void ink keeps 5:1. */
export const ACTION_LINK =
  "flex min-h-12 items-center justify-center bg-pink px-5 py-3 text-center font-pixel text-[20px] uppercase leading-5 tracking-[0.04em] text-void frame-step transition-colors duration-150 hover:bg-pink-soft active:bg-pink-deep";

/** The same, quiet: an alternative route, not the main one. */
export const QUIET_LINK =
  "flex min-h-11 items-center justify-center bg-surface-3 px-4 py-2.5 text-center font-pixel text-[18px] uppercase leading-5 tracking-[0.04em] text-ink frame-step transition-colors duration-150 hover:bg-surface-3/70";

/**
 * Tetri to "5 ₾" or "4.50 ₾". Whole lari drop the ".00". For aria labels and
 * plain strings; on screen use `<GelPrice>`, which sets the sign in the body
 * face because the pixel faces have no ₾.
 */
export function formatGel(cents: number): string {
  const lari = cents / 100;
  return `${cents % 100 === 0 ? formatNumber(lari) : lari.toFixed(2)} ₾`;
}

/** A price in lari: digits in the pixel face, the ₾ in Google Sans. */
export function GelPrice({
  cents,
  className,
}: {
  cents: number;
  className?: string;
}) {
  const lari = cents / 100;
  const text = cents % 100 === 0 ? formatNumber(lari) : lari.toFixed(2);
  return (
    <span className={cn("inline-flex items-baseline gap-1 tabular-nums", className)}>
      <span className="font-display">{text}</span>
      <span className="font-body text-[0.8em]">
        <span aria-hidden>₾</span>
        <span className="sr-only"> lari</span>
      </span>
    </span>
  );
}

/** A coin amount: the coin sprite and the number, gold. */
export function CoinPrice({
  amount,
  size = "md",
  dim = false,
}: {
  amount: number;
  size?: "sm" | "md" | "lg";
  dim?: boolean;
}) {
  const text = { sm: "text-[20px]", md: "text-[24px]", lg: "text-[40px]" }[size];
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn(dim && "opacity-50")}>
        <Sprite name="coin_spin" scale={size === "lg" ? 2 : 1} frame={0} />
      </span>
      <span
        className={cn(
          "font-display leading-none tabular-nums",
          text,
          dim ? "text-ink-faint" : "text-coin",
        )}
      >
        {formatNumber(amount)}
        <span className="sr-only"> coins</span>
      </span>
    </span>
  );
}

/** An opal amount, opal colour. */
export function OpalAmount({
  amount,
  size = "md",
}: {
  amount: number;
  size?: "sm" | "md" | "lg";
}) {
  const text = { sm: "text-[20px]", md: "text-[28px]", lg: "text-[40px]" }[size];
  return (
    <span className="inline-flex items-center gap-1.5">
      <Sprite name="icon_opal" scale={size === "lg" ? 2 : 1} />
      <span className={cn("font-display leading-none tabular-nums text-opal", text)}>
        {formatNumber(amount)}
        <span className="sr-only"> opals</span>
      </span>
    </span>
  );
}

/**
 * A buy button that asks twice.
 *
 * The first press arms it and the label says exactly what the second press
 * does; four seconds later it disarms. A stray tap must not spend money.
 * While `busy` it says what it is waiting on instead of a bare spinner.
 */
export function ConfirmButton({
  label,
  confirmLabel,
  busyLabel = "Working",
  busy,
  disabled,
  onConfirm,
}: {
  label: string;
  confirmLabel: string;
  busyLabel?: string;
  busy: boolean;
  disabled?: boolean;
  onConfirm: () => void;
}) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function press() {
    if (busy || disabled) return;
    if (armed) {
      window.clearTimeout(timer.current);
      setArmed(false);
      onConfirm();
      return;
    }
    setArmed(true);
    timer.current = window.setTimeout(() => setArmed(false), 4000);
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={press}
        disabled={disabled || busy}
        aria-live="polite"
        className={cn(
          "block min-h-14 w-full px-4 py-3.5 font-pixel text-[22px] uppercase leading-6 tracking-[0.04em] frame-step transition-colors duration-150",
          disabled
            ? "cursor-not-allowed bg-surface-3 text-ink-faint"
            : armed
              ? "bg-pink-pale text-void"
              : "bg-pink text-void hover:bg-pink-soft active:bg-pink-deep",
        )}
      >
        {busy ? (
          <span>
            {busyLabel}
            <span className="animate-[blink_0.7s_steps(2,end)_infinite]"> ▮</span>
          </span>
        ) : armed ? (
          confirmLabel
        ) : (
          label
        )}
      </button>
      {armed && !busy ? (
        <p role="status" className="text-center font-body text-[14px] leading-[18px] text-ink-muted">
          Press again within 4 seconds to confirm. Nothing is bought until you do.
        </p>
      ) : null}
    </div>
  );
}

/** The moment after buying: the coin burst, what you got, where it went. */
export function Bought({
  title,
  detail,
  onDone,
}: {
  title: string;
  detail: ReactNode;
  onDone: () => void;
}) {
  return (
    <div
      className="flex flex-col items-center gap-4 px-6 py-10 text-center"
      role="status"
    >
      <Sprite name="fx_coin_burst" scale={4} />
      <span className="font-display text-[36px] uppercase leading-none text-good">
        {title}
      </span>
      <p className="max-w-xs font-body text-[16px] leading-[22px] text-ink-muted">
        {detail}
      </p>
      <button type="button" onClick={onDone} className={cn(ACTION_LINK, "mt-2 w-full max-w-xs")}>
        Back to the shop
      </button>
    </div>
  );
}

/** "just now", "5m ago", "2d ago". `formatAgo` alone reads "now ago". */
export function ago(iso: string): string {
  const short = formatAgo(iso);
  return short === "now" ? "just now" : short ? `${short} ago` : "";
}
