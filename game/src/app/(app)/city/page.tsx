"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { CityScene } from "@/components/city-scene";
import { usePrefersReducedMotion } from "@/lib/hooks";
import { cn } from "@/lib/utils";

/**
 * `/city` — home. Night Tbilisi, with the five places of the game as signs
 * over the art. Every place is a real link; the List view is the same five
 * as a plain list (and the default under reduced motion).
 *
 * The scene is fixed and full-bleed under the app chrome, so the districts
 * are positioned in scene pixels with the scene's own `--px`/`--scene-x`.
 */

interface District {
  href: string;
  label: string;
  blurb: string;
  /** Scene pixels (180 x 320) where the sign hangs. */
  x: number;
  y: number;
}

const DISTRICTS: District[] = [
  { href: "/board", label: "Board", blurb: "See who holds the top of the season.", x: 38, y: 140 },
  { href: "/feed", label: "Feed", blurb: "Watch what players handed in tonight.", x: 40, y: 190 },
  { href: "/shop", label: "Shop", blurb: "Buy opals and spend them.", x: 140, y: 200 },
  { href: "/play", label: "Play", blurb: "Take a dare and beat the clock.", x: 80, y: 238 },
  { href: "/vote", label: "Vote", blurb: "Judge hand-ins as genuine or fake.", x: 138, y: 272 },
];

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-void";

/** Height of the sticky top bar, so the toggle is never hidden under it. */
function useTopChrome(): number {
  const [top, setTop] = useState(0);
  useEffect(() => {
    const el = document.querySelector<HTMLElement>('[data-chrome="top"]');
    if (!el) return;
    const measure = () => setTop(el.getBoundingClientRect().height);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return top;
}

export default function CityPage() {
  const reduced = usePrefersReducedMotion();
  const [pref, setPref] = useState<"map" | "list" | null>(null);
  const view = pref ?? (reduced ? "list" : "map");
  const top = useTopChrome();

  const toggle = (
    <button
      type="button"
      onClick={() => setPref(view === "map" ? "list" : "map")}
      className={cn(
        "frame-step flex min-h-11 items-center border-2 border-surface-3 bg-surface px-4 font-pixel text-[16px] uppercase leading-none tracking-[0.04em] text-ink transition-colors duration-150 ease-out hover:border-pink",
        FOCUS,
      )}
    >
      {view === "map" ? "List view" : "Map view"}
    </button>
  );

  return (
    <>
      <title>City — STIFF</title>
      {view === "map" ? (
        <div className="fixed inset-0 z-0">
          <CityScene
            fit="contain"
            cast={{ player: true, watchers: false, spotlight: true }}
            className="size-full"
          >
            <nav aria-label="Districts">
              {DISTRICTS.map((d) => (
                <Link
                  key={d.href}
                  href={d.href}
                  aria-label={`${d.label}. ${d.blurb}`}
                  className={cn(
                    "frame-step absolute flex min-h-11 min-w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center border-2 border-pink bg-surface px-3 font-pixel text-[18px] uppercase leading-none tracking-[0.04em] text-ink transition-colors duration-150 ease-out hover:bg-pink-dark",
                    FOCUS,
                  )}
                  style={
                    {
                      left: `calc(var(--scene-x) + var(--px) * ${d.x})`,
                      top: `calc(var(--scene-y) + var(--px) * ${d.y})`,
                    } as CSSProperties
                  }
                >
                  {d.label}
                </Link>
              ))}
            </nav>
          </CityScene>
          <div className="absolute left-3" style={{ top: top + 12 }}>
            {toggle}
          </div>
        </div>
      ) : (
        <>
          <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
            <CityScene
              fit="cover"
              cast={{ player: false, watchers: false, spotlight: false }}
              dim={0.55}
              className="size-full"
            />
          </div>
          <div className="relative px-4 pb-6 pt-4">
            <div className="flex items-center justify-between gap-3">
              <h1 className="font-display text-[40px] leading-none text-ink">City</h1>
              {toggle}
            </div>
            <ul className="mt-4 flex flex-col gap-2">
              {DISTRICTS.map((d) => (
                <li key={d.href}>
                  <Link
                    href={d.href}
                    className={cn(
                      "frame-step flex min-h-14 items-center justify-between gap-4 border-2 border-surface-3 bg-surface px-4 py-2 transition-colors duration-150 ease-out hover:border-pink",
                      FOCUS,
                    )}
                  >
                    <span className="font-pixel text-[22px] uppercase leading-none tracking-[0.04em] text-ink">
                      {d.label}
                    </span>
                    <span className="text-right font-body text-body-sm text-ink-muted">{d.blurb}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
      {view === "map" ? <h1 className="sr-only">City</h1> : null}
    </>
  );
}
