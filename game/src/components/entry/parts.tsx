"use client";

import { useId, useSyncExternalStore, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Shared bits of the front door (title, join, login).
 *
 * Everything here sits on solid panels: the city is behind, never under
 * text. The glow, if any, goes on a parent because `.frame-step` is a
 * clip-path and would clip it.
 */

/** A solid, stepped-corner panel. */
export function EntryPanel({
  children,
  className,
  tone = "dim",
}: {
  children: ReactNode;
  className?: string;
  tone?: "dim" | "pink";
}) {
  return (
    <div className={cn("p-0.5", tone === "pink" ? "bg-pink-deep" : "bg-surface-3")}>
      <div className={cn("frame-step bg-surface p-4 sm:p-5", className)}>{children}</div>
    </div>
  );
}

const subscribeResize = (notify: () => void) => {
  window.addEventListener("resize", notify);
  return () => window.removeEventListener("resize", notify);
};

/** Largest whole-number scale at which a sprite `spriteW` wide fits. */
export function useFitScale(spriteW: number, maxCss: number, min = 1) {
  const width = useSyncExternalStore(
    subscribeResize,
    () => window.innerWidth,
    () => 375,
  );
  const room = Math.min(width - 32, maxCss);
  return Math.max(min, Math.floor(room / spriteW));
}

/** A labelled input in the body face, 16px+, with a visible box. */
export function EntryField({
  label,
  hint,
  className,
  id,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  label: string;
  hint?: ReactNode;
}) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="font-label text-[14px] text-ink-muted">
        {label}
      </label>
      <input
        id={fieldId}
        aria-describedby={hint ? `${fieldId}-hint` : undefined}
        className={cn(
          "min-h-12 w-full border-2 border-surface-3 bg-void px-3 font-body text-[16px] text-ink [color-scheme:dark]",
          "placeholder:text-ink-faint transition-colors duration-150",
          "focus-visible:border-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan",
          className,
        )}
        {...props}
      />
      {hint ? (
        <p id={`${fieldId}-hint`} className="font-body text-[14px] leading-5 text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** The one primary action: solid pink, pixel type. */
export function EntryButton({
  children,
  loading,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return (
    <button
      type="submit"
      disabled={loading || props.disabled}
      className={cn(
        "min-h-14 w-full border-2 border-pink bg-pink-deep px-4 font-pixel text-[22px] uppercase tracking-[0.04em] text-bone",
        "transition-[transform,background-color] duration-150 ease-out hover:bg-pink active:translate-y-0.5",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan",
        "disabled:opacity-60",
        className,
      )}
      {...props}
    >
      {loading ? "ONE MOMENT" : children}
    </button>
  );
}

/** Error text on the panel: says what happened. */
export function EntryError({ messages }: { messages: string[] }) {
  if (!messages.length) return null;
  return (
    <div role="alert" className="flex flex-col gap-1 border-2 border-danger bg-void p-3">
      {messages.map((m) => (
        <p key={m} className="font-body text-[16px] leading-6 text-ink">
          {m}
        </p>
      ))}
    </div>
  );
}

export const linkClass =
  "inline-flex min-h-11 items-center font-body text-[16px] text-cyan underline underline-offset-4 hover:text-bone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";
