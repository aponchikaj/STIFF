"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CityScene } from "@/components/city-scene";
import { EntryPanel, linkClass, useFitScale } from "@/components/entry/parts";
import { Sprite } from "@/components/sprite";
import { CabinetMenu } from "@/components/ui";
import { usePrefersReducedMotion } from "@/lib/hooks";
import { useSignedInRedirect } from "@/lib/queries";
import type { EnrolmentRole } from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * The title screen: night Tbilisi, the player in the spotlight, and one
 * question in a solid panel above them. The panel stays in the sky so the
 * characters at the bottom are never covered. Picking an answer links
 * straight to `/join` with the side set; there is no PRESS START gate.
 */

const SIDES: EnrolmentRole[] = ["watcher", "player"];
const CYCLE_MS = 3000;
const ease = [0.16, 1, 0.3, 1] as const;

export default function TitleScreen() {
  const { pending, isSignedIn } = useSignedInRedirect();
  const scale = useFitScale(80, 480, 2);

  if (pending) {
    return <main className="min-h-dvh bg-void" />;
  }

  return (
    <main className="relative min-h-dvh overflow-hidden bg-void">
      <CityScene fit="contain" className="absolute inset-0" />

      <div className="relative z-10 mx-auto flex w-full max-w-[560px] flex-col items-center gap-4 px-4 pb-6 pt-[max(1.5rem,env(safe-area-inset-top))]">
        <h1 className="m-0">
          <span className="sr-only">STIFF</span>
          <Sprite name="type_wordmark_chrome" scale={scale} />
        </h1>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease }}
          className="w-full"
        >
          <EntryPanel className="flex flex-col items-center gap-3">
            <p className="font-pixel text-[22px] uppercase tracking-[0.04em] text-bone">
              Are you a?
            </p>
            <CabinetMenu
              label="Pick a side"
              size="lg"
              items={SIDES.slice()
                .reverse()
                .map((side) => ({
                  key: side,
                  label: side,
                  href: `/join?side=${side}`,
                  
                  tone: side === "player" ? "pink" : "blue",
                }))}
            />

            <hr className="my-1 w-full border-0 border-t-2 border-surface-3" />

            <Link href="/feed" className={linkClass}>
              Watch the feed first
            </Link>

            {isSignedIn ? null : (
              <p className="flex flex-wrap items-center justify-center gap-x-2 font-body text-[16px] text-ink-muted">
                <span className="inline-flex items-baseline gap-1.5">
                  If you already are a <CyclingRole />
                </span>
                <Link href="/login" className={cn(linkClass, "font-pixel text-[18px] uppercase no-underline")}>
                  Log in
                </Link>
              </p>
            )}
          </EntryPanel>
        </motion.div>
      </div>
    </main>
  );
}

/** PLAYER, then WATCHER, every three seconds. */
function CyclingRole() {
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setIndex((i) => (i + 1) % SIDES.length), CYCLE_MS);
    return () => window.clearInterval(id);
  }, []);

  const side = SIDES[index];

  return (
    <span className="relative inline-flex overflow-hidden" aria-live="off">
      <span aria-hidden className="invisible font-pixel text-[18px] uppercase">
        WATCHER
      </span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={side}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: "100%" }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: "-100%" }}
          transition={{ duration: 0.25, ease }}
          className={cn(
            "absolute inset-0 font-pixel text-[18px] uppercase",
            side === "watcher" ? "text-cyan" : "text-pink-soft",
          )}
        >
          {side}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
