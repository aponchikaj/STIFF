"use client";

import { CabinetMenu, Display, Label } from "@/components/ui";
import { Sprite } from "@/components/sprite";

/**
 * The 404, as the cabinet would tell it: GAME OVER, a broken heart, and a
 * CONTINUE? menu. Nothing redirects on its own, because a page that moves
 * you somewhere you did not ask to go is a second wrong turn. The heart
 * breaks once on arrival and holds still; under reduced motion it simply
 * shows its first frame.
 */
export function NotFoundScreen() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-14 text-center">
      <Sprite name="heart_break" scale={6} />

      <h1 className="flex flex-col items-center gap-2">
        <Display size="colossal">Game over</Display>
        <span className="sr-only">404, page not found.</span>
      </h1>

      <div className="flex max-w-sm flex-col items-center gap-3">
        <Label tone="muted">404 · Stage not found</Label>
        <p className="font-body text-[17px] leading-[26px] text-ink-muted">
          This page declined its task, lost its last heart and got demoted to
          watcher. Nothing is here to hand in.
        </p>
      </div>

      <div className="mt-4 flex flex-col items-center gap-2">
        <span className="font-pixel text-[22px] uppercase tracking-[0.06em] text-ink">
          Continue?
        </span>
        <CabinetMenu
          label="Ways out"
          className="pl-6"
          items={[
            { key: "yes", label: "Yes", href: "/city" },
            { key: "no", label: "No", href: "/", tone: "blue" },
          ]}
        />
      </div>
    </main>
  );
}
