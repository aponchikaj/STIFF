"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { CityScene } from "@/components/city-scene";
import { LiveDareBar } from "@/components/live-dare-bar";
import { StatusStrip, TabBar } from "@/components/nav";

/**
 * The chrome every in-game screen shares.
 *
 * The city sits fixed behind everything, dimmed (z-0, inert). Content is a
 * centred column of at most 560px above it. The bottom "dock" (live-dare bar
 * over the phone tab bar) is sticky and in flow, so it pins to the viewport
 * bottom without any padding on the page, and `data-chrome="bottom"` keeps
 * full-screen views (the feed) able to measure it. `/city` draws its own
 * undimmed scene, so the backdrop is skipped there.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  const onCity = usePathname() === "/city";
  const dock = useRef<HTMLDivElement>(null);

  // Screens with their own sticky bottom bar (play, hand-in) sit on top of
  // the dock: publish its height as --tabbar-h.
  useEffect(() => {
    const el = dock.current;
    if (!el) return;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => root.style.setProperty("--tabbar-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--tabbar-h");
    };
  }, []);

  return (
    <div className="relative min-h-dvh bg-void">
      {onCity ? null : (
        <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
          <CityScene
            fit="cover"
            cast={{ player: false, watchers: false, spotlight: false }}
            dim={0.55}
            className="size-full"
          />
        </div>
      )}
      <div className="relative z-10 flex min-h-dvh flex-col pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
        <StatusStrip />
        <div className="mx-auto w-full max-w-[560px] flex-1 md:pb-10">{children}</div>
        <div ref={dock} data-chrome="bottom" className="sticky bottom-0 z-40">
          <LiveDareBar />
          <TabBar />
        </div>
      </div>
    </div>
  );
}
