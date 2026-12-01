"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { sprite } from "@/lib/sprites";
import { Sprite } from "./sprite";

const MARK = sprite("type_wordmark_chrome");

/**
 * The STIFF wordmark: the chrome sprite, at the largest whole-number scale
 * that fits. A pixel mark at 3.4x smears, so the width steps 3x, 4x, 5x
 * rather than sliding.
 *
 * `children` is only the accessible name; the picture is the sprite.
 */
export function Wordmark({
  children = "STIFF",
  className,
  vw = 0.78,
  maxPx = 480,
}: {
  children?: string;
  className?: string;
  /** Share of the viewport width the mark may span, 0 to 1. */
  vw?: number;
  /** Hard cap on the mark's width in px. */
  maxPx?: number;
}) {
  // 4x on the server and first paint (320px); corrected on mount.
  const [scale, setScale] = useState(4);

  useEffect(() => {
    const fit = () => {
      const room = Math.min(window.innerWidth * vw, maxPx);
      setScale(Math.max(1, Math.floor(room / MARK.w)));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [vw, maxPx]);

  return (
    <div className={cn("relative select-none", className)}>
      <Sprite name="type_wordmark_chrome" scale={scale} label={children} className="block" />
    </div>
  );
}
