"use client";

/**
 * Form controls on night.
 *
 * Inputs sit on the darkest panel (surface) with a 2px ice border; focus
 * turns the border pink and adds a ring (a real ring, not glow alone).
 * Text is Google Sans at 16px or more (so iOS does not zoom), labels sit
 * above, errors are heart red with an icon and say what to do.
 *
 * Every field is labelled. A placeholder is not a label: it disappears the
 * moment someone types.
 */

import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Icon } from "./icon";
import { Sprite } from "./sprite";
import { Label } from "./ui";

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label: string;
  hint?: ReactNode;
  error?: string;
}

export function Field({ label, hint, error, className, id, ...props }: FieldProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;

  return (
    <div className="group flex flex-col gap-2">
      <label htmlFor={fieldId} className="w-fit cursor-pointer">
        <Label
          tone={error ? "heart" : "muted"}
          className="transition-colors group-focus-within:text-pink-soft"
        >
          {label}
        </Label>
      </label>

      <input
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={cn(
          "min-h-11 w-full bg-surface px-3 py-2.5 outline-none",
          "font-body text-[16px] leading-6 text-ink",
          "placeholder:text-ink-faint",
          "border-2 transition-colors duration-150",
          error
            ? "border-heart"
            : "border-blue-deep hover:border-blue focus:border-pink",
          // The ring is the border plus a 2px pink halo that is not glow.
          "focus-visible:shadow-[0_0_0_2px_var(--color-pink-dark)]",
          "disabled:opacity-50",
          className,
        )}
        {...props}
      />

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-start gap-2 font-body text-[15px] leading-5 text-heart"
        >
          <Icon name="warning" size="xs" className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={hintId} className="font-body text-[14px] leading-5 text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/**
 * A choice between two or three things, as big tappable rows.
 *
 * Real radios under the hood so arrow keys, labels and form submission all
 * behave; the visual is a `peer-checked` restyle. The selected row gets the
 * pink border and the blinking cursor.
 */
export function ChoiceGroup<T extends string>({
  name,
  value,
  onChange,
  options,
}: {
  name: string;
  value: T | null;
  onChange: (value: T) => void;
  options: { value: T; label: string; description?: string; icon?: ReactNode }[];
}) {
  return (
    <div role="radiogroup" className="flex flex-col gap-3">
      {options.map((option) => {
        const checked = value === option.value;
        return (
          <label
            key={option.value}
            className="group relative block min-h-11 cursor-pointer select-none"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />

            <div
              className={cn(
                "flex items-start gap-3 border-2 px-4 py-4 transition-colors duration-150",
                "peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-coin",
                checked
                  ? "border-pink bg-surface-2"
                  : "border-surface-3 bg-surface group-hover:border-blue-deep",
              )}
            >
              <span aria-hidden className="mt-1 flex w-4 shrink-0 justify-center">
                {checked ? <Sprite name="ui_cursor" scale={2} /> : null}
              </span>

              {option.icon ? (
                <span
                  className={cn(
                    "shrink-0 transition-opacity duration-150",
                    checked ? "opacity-100" : "opacity-60 group-hover:opacity-90",
                  )}
                >
                  {option.icon}
                </span>
              ) : null}

              <span className="flex min-w-0 flex-col gap-1.5">
                <span
                  className={cn(
                    "font-pixel text-[22px] uppercase leading-6 tracking-[0.06em]",
                    checked ? "text-pink-soft" : "text-ink",
                  )}
                >
                  {option.label}
                </span>
                {option.description ? (
                  <span className="font-body text-[16px] leading-6 text-ink-muted">
                    {option.description}
                  </span>
                ) : null}
              </span>
            </div>
          </label>
        );
      })}
    </div>
  );
}
