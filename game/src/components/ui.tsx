"use client";

/**
 * The primitives, in the pixel world.
 *
 * Night Tbilisi: solid night panels with 2px pixel borders and stepped
 * corners, crisp lit type, pink for the one action. The world dims; the UI
 * is flat.
 *
 * The clip-path trap: `.frame-step` clips box-shadow, filter and any outline
 * drawn outside the element. So glows live on a parent, and focus rings on
 * stepped elements are drawn INSET (negative outline offset).
 */

import { motion, type HTMLMotionProps } from "framer-motion";
import Link from "next/link";
import { forwardRef, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { IconName } from "@/lib/icons";
import type { SpriteName } from "@/lib/sprites";
import { Icon } from "./icon";
import { Sprite } from "./sprite";

/** Inset gold ring for clipped (stepped) controls. */
const FOCUS_INSET =
  "focus-visible:outline-[3px] focus-visible:outline-coin focus-visible:-outline-offset-[5px] focus-visible:shadow-none";
/** Ring for unclipped controls. */
const FOCUS_RING =
  "focus-visible:outline-[3px] focus-visible:outline-coin focus-visible:outline-offset-2 focus-visible:shadow-none";

/* ================================================================== type */

type DisplaySize = "sm" | "hero" | "title" | "mega" | "colossal";

/**
 * The display ladder, in Jersey 20. The face is compact, so the steps sit
 * higher than the old ones; leading is about 1 so a wrapped heading holds
 * together. `colossal` tops out at 96px (6rem).
 */
const displaySizes: Record<DisplaySize, string> = {
  sm: "text-[clamp(22px,5vw,28px)] leading-[1.05]",
  hero: "text-[clamp(30px,7vw,40px)] leading-[1]",
  title: "text-[clamp(38px,10vw,56px)] leading-[0.98]",
  mega: "text-[clamp(52px,14vw,80px)] leading-[0.95]",
  colossal: "text-[clamp(64px,20vw,96px)] leading-[0.92]",
};

/**
 * A heading in the display face: crisp lit type on night, with a 3px glow at
 * most (contrast is computed without it). `scanlines` is accepted for
 * compatibility and ignored: nothing is cut through the glyphs any more.
 */
export function Display({
  children,
  size = "hero",
  tone = "bone",
  className,
}: {
  children: ReactNode;
  size?: DisplaySize;
  /** @deprecated No effect. Kept so existing call sites compile. */
  scanlines?: boolean;
  tone?: "bone" | "cyan" | "blue" | "muted" | "pink";
  className?: string;
}) {
  const tones = {
    bone: "text-ink [text-shadow:0_0_3px_var(--color-blue-deep)]",
    cyan: "text-cyan [text-shadow:0_0_3px_var(--color-blue-deep)]",
    blue: "text-blue",
    pink: "text-pink-soft",
    muted: "text-ink-faint",
  } as const;

  return (
    <span
      className={cn(
        "inline-block text-balance font-display uppercase pixel-snap",
        displaySizes[size],
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** A caption or field label, in the pixel face. */
export function Label({
  children,
  tone = "blue",
  className,
}: {
  children: ReactNode;
  tone?: "blue" | "muted" | "faint" | "coin" | "heart" | "good" | "caution";
  className?: string;
}) {
  const tones = {
    blue: "text-blue",
    muted: "text-ink-muted",
    faint: "text-ink-faint",
    coin: "text-coin",
    heart: "text-heart",
    good: "text-good",
    caution: "text-caution",
  } as const;

  return (
    <span
      className={cn(
        "font-pixel text-[15px] leading-4 uppercase tracking-[0.06em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Body copy, in Google Sans. 16px minimum. */
export function Body({
  children,
  size = "md",
  className,
}: {
  children: ReactNode;
  size?: "md" | "sm";
  className?: string;
}) {
  return (
    <p
      className={cn(
        "font-body text-ink-muted",
        size === "md" ? "text-[17px] leading-[26px]" : "text-[16px] leading-6",
        className,
      )}
    >
      {children}
    </p>
  );
}

/* ================================================================ button */

type ButtonVariant =
  | "primary"
  | "secondary"
  | "danger"
  | "ghost"
  | "text"
  | "quiet"
  | "coin"
  | "good";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows the pixel cursor before the label. Off unless asked for. */
  marker?: boolean;
  icon?: IconName;
  loading?: boolean;
  fullWidth?: boolean;
  /** Why the button is disabled. Shown under it and read by screen readers. */
  reason?: string;
}

/**
 * Each variant is an outer shell (the edge: a 2px bottom lip or a 2px ice
 * border) and an inner face. A press moves the face down 1px into the lip.
 */
const buttonShell: Record<ButtonVariant, string> = {
  primary: "bg-pink-dark pb-0.5",
  secondary: "bg-blue p-0.5",
  danger: "bg-heart-dim pb-0.5",
  coin: "bg-coin-deep pb-0.5",
  good: "bg-surface-3 pb-0.5",
  ghost: "bg-transparent",
  quiet: "bg-transparent",
  text: "bg-transparent",
};

const buttonFace: Record<ButtonVariant, string> = {
  primary: "bg-pink text-void hover:bg-pink-soft",
  secondary: "bg-surface-2 text-ink hover:bg-surface-3",
  danger: "bg-heart text-void hover:brightness-110",
  coin: "bg-coin text-void hover:brightness-110",
  good: "bg-good text-void hover:brightness-110",
  ghost: "text-ink-muted hover:bg-surface-2 hover:text-ink",
  quiet: "text-ink-muted hover:bg-surface-2 hover:text-ink",
  text: "text-cyan underline decoration-2 underline-offset-4 hover:text-ink",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "text-[18px] leading-5 gap-2 px-3",
  md: "text-[22px] leading-6 gap-2.5 px-5",
  lg: "text-[28px] leading-8 gap-3 px-6",
};
const buttonMin: Record<ButtonSize, string> = {
  sm: "min-h-11",
  md: "min-h-11",
  lg: "min-h-14",
};

/**
 * The button. Primary is a pink face with a darker lip; secondary is a night
 * panel with an ice border; danger is heart red. Loading swaps the label for
 * a pixel spinner without changing the width. Focus is a 3px gold ring drawn
 * inside the stepped corners.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    children,
    variant = "primary",
    size = "md",
    marker = false,
    icon,
    loading = false,
    fullWidth = false,
    reason,
    className,
    disabled,
    ...props
  },
  ref,
) {
  const inert = disabled || loading;
  const reasonId = useId();
  const showReason = Boolean(reason && disabled);

  const button = (
    <motion.button
      ref={ref}
      type="button"
      disabled={inert}
      aria-busy={loading || undefined}
      aria-describedby={showReason ? reasonId : props["aria-describedby"]}
      className={cn(
        "group relative inline-flex flex-col frame-step font-pixel uppercase tracking-[0.04em]",
        "transition-colors duration-150 ease-out",
        "disabled:cursor-not-allowed",
        inert && !loading && "opacity-50",
        buttonShell[variant],
        buttonMin[size],
        FOCUS_INSET,
        fullWidth ? "w-full" : undefined,
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          "relative flex flex-1 items-center justify-center whitespace-nowrap transition-transform duration-75 group-active:translate-y-px",
          buttonFace[variant],
          buttonSizes[size],
        )}
      >
        {marker ? <Sprite name="ui_cursor" scale={1} /> : null}
        {icon ? <Icon name={icon} size="sm" /> : null}
        {/* The label stays in flow while loading so the width never jumps. */}
        <span className={cn(loading && "invisible")}>{children}</span>
        {loading ? (
          <span className="absolute inset-0 flex items-center justify-center">
            <PixelSpinner />
            <span className="sr-only">Working</span>
          </span>
        ) : null}
      </span>
    </motion.button>
  );

  if (!showReason) return button;

  return (
    <span className={cn("inline-flex flex-col gap-1.5", fullWidth && "w-full")}>
      {button}
      <span id={reasonId} className="font-body text-[14px] leading-5 text-ink-muted">
        {reason}
      </span>
    </span>
  );
});

/** Three stepped squares, lit in turn. Static under reduced motion. */
function PixelSpinner({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex items-center gap-1", className)}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="block size-2 bg-current animate-[blink_0.9s_steps(2,end)_infinite]"
          style={{ animationDelay: `${i * 0.3}s` }}
        />
      ))}
    </span>
  );
}

/** A bare icon with a 44px hit area. For close, back, like, share. */
export function IconButton({
  name,
  label,
  size = "sm",
  tone,
  active,
  className,
  ...props
}: {
  name: IconName;
  /** Required: an icon alone has no accessible name. */
  label: string;
  size?: "sm" | "md";
  tone?: "heart" | "coin";
  active?: boolean;
  className?: string;
} & Omit<HTMLMotionProps<"button">, "children">) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      aria-pressed={active}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center p-2 transition-opacity duration-150 active:translate-y-px",
        FOCUS_RING,
        active ? "opacity-100" : "opacity-70 hover:opacity-100",
        className,
      )}
      {...props}
    >
      <Icon
        name={name}
        size={size === "md" ? "md" : "sm"}
        glow={active ? (tone ?? true) : undefined}
        dim={!active && !tone}
      />
    </motion.button>
  );
}

/* ========================================================== cabinet menu */

export interface CabinetItem {
  key: string;
  label: ReactNode;
  /** A link... */
  href?: string;
  /** ...or an action. One of the two. */
  onClick?: () => void;
  disabled?: boolean;
  /**
   * `pink` (default): selected item is the action pink. `blue`: selected is
   * ice. `danger`: the destructive answer, heart red.
   */
  tone?: "blue" | "pink" | "danger";
}

/**
 * The CONTINUE? menu: answers on one line, one selected, with the blinking
 * ui_cursor sprite (2 fps) beside it.
 *
 * The caret is always on something, the first item until the pointer, focus
 * or left/right move it, so a keyboard player steps through it like a stick.
 */
export function CabinetMenu({
  items,
  label,
  size = "md",
  tone = "pink",
  busyKey,
  className,
}: {
  items: CabinetItem[];
  /** Accessible name for the group. */
  label: string;
  size?: "md" | "lg";
  /** Default tone for items that do not set their own. */
  tone?: "blue" | "pink";
  /** An item whose action is in flight shows the spinner. */
  busyKey?: string;
  className?: string;
}) {
  const [selected, setSelected] = useState(items[0]?.key);
  const refs = useRef<Record<string, HTMLElement | null>>({});

  const step = (delta: number) => {
    const live = items.filter((item) => !item.disabled);
    if (live.length === 0) return;
    const at = live.findIndex((item) => item.key === selected);
    const next = live[(at + delta + live.length) % live.length];
    setSelected(next.key);
    refs.current[next.key]?.focus();
  };

  return (
    <nav
      aria-label={label}
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-14 gap-y-2",
        size === "lg" && "sm:gap-x-20",
        className,
      )}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          step(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          step(1);
        }
      }}
    >
      {items.map((item) => {
        const on = selected === item.key;
        const itemTone = item.tone ?? tone;
        const busy = busyKey === item.key;
        const classes = cn(
          "relative inline-flex min-w-11 items-center justify-center font-pixel uppercase tracking-[0.06em] transition-colors duration-150",
          "disabled:pointer-events-none disabled:opacity-40",
          FOCUS_RING,
          size === "lg" ? "min-h-14 text-[30px]" : "min-h-11 text-[24px]",
          itemTone === "danger"
            ? on
              ? "text-heart"
              : "text-heart/75"
            : itemTone === "pink"
              ? on
                ? "text-pink-soft"
                : "text-ink-muted"
              : on
                ? "text-cyan"
                : "text-blue",
        );
        const caret = (
          <span
            aria-hidden
            // Out of flow, so the caret cannot push the word sideways.
            className={cn("absolute right-full top-1/2 mr-2 -translate-y-1/2", !on && "invisible")}
          >
            <Sprite name="ui_cursor" scale={2} />
          </span>
        );
        const content = busy ? <PixelSpinner /> : item.label;
        const select = () => setSelected(item.key);
        const ref = (node: HTMLElement | null) => {
          refs.current[item.key] = node;
        };

        return item.href ? (
          <Link
            key={item.key}
            ref={ref}
            href={item.href}
            onMouseEnter={select}
            onFocus={select}
            className={classes}
          >
            {caret}
            {content}
          </Link>
        ) : (
          <button
            key={item.key}
            ref={ref}
            type="button"
            disabled={item.disabled || busy}
            onClick={item.onClick}
            onMouseEnter={select}
            onFocus={select}
            className={classes}
          >
            {caret}
            {content}
          </button>
        );
      })}
    </nav>
  );
}

/* =============================================================== surface */

/**
 * A solid night panel: 2px pixel border, stepped corners, no radius.
 *
 * `glow` puts a soft bloom on a wrapper (the clip-path would eat it on the
 * panel itself). `scanlines` is accepted and ignored.
 */
export function Panel({
  children,
  className,
  glow = false,
  raised = false,
  tone = "default",
}: {
  children: ReactNode;
  className?: string;
  /** @deprecated No effect. */
  scanlines?: boolean;
  glow?: boolean;
  /** Use the lighter night (surface-2) so a panel on a panel reads. */
  raised?: boolean;
  tone?: "default" | "info" | "danger";
}) {
  const panel = (
    <div
      className={cn(
        "relative frame-step border-2",
        raised ? "bg-surface-2" : "bg-surface",
        tone === "danger"
          ? "border-heart-dim"
          : tone === "info"
            ? "border-blue-deep"
            : "border-surface-3",
        className,
      )}
    >
      {children}
    </div>
  );
  return glow ? <div className="bloom-blue-sm">{panel}</div> : panel;
}

/** A 2px rule. The only line in the system. */
export function Rule({
  className,
  tone = "dim",
}: {
  className?: string;
  tone?: "dim" | "blue";
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "w-full border-t-2",
        tone === "blue" ? "border-blue-deep" : "border-surface-2",
        className,
      )}
    />
  );
}

/* =================================================================== HUD */

/**
 * One heart, from the sprite sheet. `size` is the height it aims for; the
 * scale is rounded to a whole number because the art is 16px and a pixel
 * heart at 1.5x smears. `breaking` plays heart_break once (holds on its
 * last frame).
 */
export function PixelHeart({
  alive,
  size = 16,
  breaking = false,
  className,
}: {
  alive: boolean;
  size?: number;
  breaking?: boolean;
  className?: string;
}) {
  const scale = Math.max(1, Math.round(size / 16));
  const name: SpriteName = breaking ? "heart_break" : alive ? "heart_full" : "heart_empty";
  return <Sprite name={name} scale={scale} className={cn("block", className)} />;
}

/**
 * The heart row, announced as one thing ("2 of 3 hearts"). Spent hearts stay
 * in place and go empty: a row that shrinks hides what was lost. `breaking`
 * is the index of a heart that plays its break animation.
 */
export function Hearts({
  remaining,
  total,
  size = 24,
  breaking,
  className,
}: {
  remaining: number;
  total: number;
  size?: number;
  /** Index of a heart to show breaking. */
  breaking?: number;
  className?: string;
}) {
  const safeTotal = Math.max(0, total);
  const safeRemaining = Math.min(Math.max(0, remaining), safeTotal);

  return (
    <div
      className={cn("flex items-center gap-1", className)}
      role="img"
      aria-label={`${safeRemaining} of ${safeTotal} hearts`}
    >
      {Array.from({ length: safeTotal }, (_, index) => (
        <PixelHeart
          key={index}
          alive={index < safeRemaining}
          breaking={breaking === index}
          size={size}
        />
      ))}
    </div>
  );
}

type StatTone = "default" | "coin" | "heart" | "cyan" | "good";

const statTones: Record<StatTone, string> = {
  default: "text-ink",
  coin: "text-coin",
  heart: "text-heart",
  cyan: "text-cyan",
  good: "text-good",
};

/** Pick a sprite for the stats that have one: coins, opals, Nerve. */
function statSprite(
  sprite: SpriteName | undefined,
  icon: IconName | undefined,
  tone: StatTone,
  label: string | undefined,
): SpriteName | undefined {
  if (sprite) return sprite;
  if (icon === "opal") return "icon_opal";
  if (icon) return undefined;
  if (label?.toLowerCase() === "nerve") return "icon_nerve";
  if (tone === "coin") return "coin_spin";
  return undefined;
}

/** A labelled number: coins, Nerve, rank, a count. Jersey numerals. */
export function Stat({
  icon,
  sprite,
  value,
  label,
  tone = "default",
  size = "md",
  className,
}: {
  icon?: IconName;
  /** A sprite instead of an icon. Coin, opal and Nerve pick theirs automatically. */
  sprite?: SpriteName;
  value: ReactNode;
  label?: string;
  tone?: StatTone;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const valueSize = {
    sm: "text-[22px] leading-6",
    md: "text-[30px] leading-8",
    lg: "text-[44px] leading-[44px]",
  }[size];
  const spriteName = statSprite(sprite, icon, tone, label);

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      {spriteName ? (
        <Sprite name={spriteName} scale={size === "lg" ? 3 : size === "md" ? 2 : 1} />
      ) : icon ? (
        <Icon name={icon} size={size === "lg" ? "md" : "sm"} />
      ) : null}
      <div className="flex flex-col gap-0.5">
        <span className={cn("font-display tabular-nums", valueSize, statTones[tone])}>
          {value}
        </span>
        {label ? <Label tone="faint">{label}</Label> : null}
      </div>
    </div>
  );
}

/* ================================================================ dialog */

interface DialogProps {
  open: boolean;
  title: string;
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  destructive?: boolean;
  busy?: boolean;
}

/**
 * The ARE YOU SURE? box: a night panel over a dimmed world, answers as a
 * cabinet menu with the cursor on YES. Escape and the backdrop both cancel,
 * because a confirmation whose only exit is "No" traps anyone who opened it
 * by accident.
 */
export function Dialog({
  open,
  title,
  children,
  confirmLabel = "YES",
  cancelLabel = "NO",
  onConfirm,
  onCancel,
  destructive = false,
  busy = false,
}: DialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onKeyDown={(event) => {
        if (event.key === "Escape") onCancel();
      }}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.15 }}
        className="absolute inset-0 bg-void/90"
        onClick={onCancel}
      />

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-md"
      >
        <Panel glow raised className="flex flex-col items-center gap-5 px-6 py-8 text-center">
          <Display size="hero">{title}</Display>

          {children ? <Body size="sm" className="max-w-sm">{children}</Body> : null}

          <CabinetMenu
            label={title}
            className="mt-1 pl-6"
            busyKey={busy ? "confirm" : undefined}
            items={[
              {
                key: "confirm",
                label: confirmLabel,
                onClick: onConfirm,
                tone: destructive ? "danger" : "pink",
              },
              { key: "cancel", label: cancelLabel, onClick: onCancel, disabled: busy, tone: "blue" },
            ]}
          />
        </Panel>
      </motion.div>
    </div>
  );
}

/* ================================================================ states */

/** A spinning coin and a label, for everything still loading. */
export function Loading({ label = "LOADING" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-3 py-10">
      <Sprite name="coin_spin" scale={2} />
      <span className="font-pixel text-[18px] uppercase tracking-[0.06em] text-ink-muted">
        {label}
      </span>
    </div>
  );
}

/**
 * Nothing here yet: a small sprite, a line, human copy, and an optional
 * action. `icon` still works (the old icon is tinted down); without it the
 * watcher's eye is used.
 */
export function Empty({
  icon,
  sprite,
  title,
  children,
  action,
}: {
  icon?: IconName;
  sprite?: SpriteName;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mx-auto my-10 flex max-w-sm flex-col items-center gap-4 border-2 border-surface-3 bg-surface/95 px-5 py-8 text-center frame-step">
      {icon && !sprite ? (
        <Icon name={icon} size="lg" className="opacity-60" />
      ) : (
        <Sprite name={sprite ?? "icon_eye"} scale={3} className="opacity-80" />
      )}
      <p className="font-pixel text-[22px] uppercase tracking-[0.06em] text-ink">{title}</p>
      {children ? <Body size="sm" className="max-w-xs">{children}</Body> : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

/** Something went wrong, said plainly, in a danger panel. */
export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 frame-step border-2 border-heart-dim bg-surface px-3 py-2.5"
    >
      <Icon name="warning" size="sm" className="mt-0.5 shrink-0" />
      <p className="font-body text-[16px] leading-6 text-ink">{children}</p>
    </div>
  );
}

/* ================================================================ layout */

/** The spec grid: 4 / 8 / 12 columns, 16px gutter. */
export function Grid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid-stiff", className)}>{children}</div>;
}

/** Standard page padding and width: a centred column, 16px gutters. */
export function Screen({
  children,
  className,
  width = "md",
}: {
  children: ReactNode;
  className?: string;
  width?: "sm" | "md" | "lg" | "full";
}) {
  const widths = {
    sm: "max-w-md",
    md: "max-w-[560px]",
    lg: "max-w-5xl",
    full: "max-w-none",
  } as const;

  return (
    <div className={cn("mx-auto w-full px-4", widths[width], className)}>{children}</div>
  );
}

/**
 * A screen's heading block: optional back link, the title in Jersey, an
 * optional line under it. `eyebrow` is accepted and ignored (no kickers
 * above headings in this design).
 */
export function PageHead({
  title,
  back,
  children,
}: {
  /** @deprecated No effect. */
  eyebrow?: string;
  title: string;
  /** A back link above the title. */
  back?: { href: string; label?: string };
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3 pb-6 pt-8">
      {back ? (
        <Link
          href={back.href}
          className={cn(
            "-ml-2 inline-flex min-h-11 w-fit items-center gap-2 px-2 font-pixel text-[18px] uppercase tracking-[0.06em] text-blue hover:text-cyan",
            FOCUS_RING,
          )}
        >
          <Icon name="arrow-left" size="xs" />
          {back.label ?? "Back"}
        </Link>
      ) : null}
      <h1>
        <Display size="title">{title}</Display>
      </h1>
      {children ? <Body size="sm" className="max-w-md">{children}</Body> : null}
    </header>
  );
}
