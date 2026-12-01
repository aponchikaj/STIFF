"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { SCENE_H, SCENE_W, sprite, spriteUrl, type SpriteName } from "@/lib/sprites";
import { usePrefersReducedMotion } from "@/lib/hooks";
import { cn } from "@/lib/utils";

/**
 * Night Tbilisi, live.
 *
 * One canvas at the scene's logical size (180 x 320), scaled by the largest
 * whole number that fits, so every pixel stays a square block. Layers drift
 * at different speeds; windows, stars and the TV-tower beacons animate from
 * their own sprite frames.
 *
 * `fit` decides how the scene meets its box:
 *   - "contain": the whole scene, letterboxed (home map, title).
 *   - "cover": fills the box at an integer scale, cropped from the top
 *     (the backdrop behind app screens).
 *
 * Overlays (district buttons, HUD) are children positioned in scene pixels:
 * the container exposes `--px` (the integer scale in CSS px) and the
 * scene's offset, so `left: calc(var(--px) * 90)` lands on scene x = 90.
 *
 * Under reduced motion, a hidden tab, or `still`, it draws one frame and
 * stops. The canvas is decoration: `aria-hidden`, and every place it shows
 * is also a real link.
 */

/** `fill`: a landmark-free copy used beside the centre on wide screens. */
type Layer = { name: SpriteName; y: number; speed: number; fill?: SpriteName };

const LAYERS: Layer[] = [
  // The sky and the hills carry the landmarks (moon, Narikala, TV tower):
  // they hold still and appear once, centred; their fill copies tile beside.
  { name: "bg_sky", y: 0, speed: 0, fill: "bg_sky_fill" },
  { name: "bg_hills", y: 112, speed: 0, fill: "bg_hills_fill" },
  { name: "bg_houses", y: 168, speed: 2.5 },
  { name: "bg_bridge", y: 252, speed: 4 },
];

export interface CityCast {
  /** Draw the player under the spotlight. */
  player?: boolean;
  /** Draw watchers either side of the player. */
  watchers?: boolean;
  spotlight?: boolean;
}

const NAMES: SpriteName[] = [
  ...LAYERS.map((l) => l.name),
  "bg_sky_fill",
  "bg_hills_fill",
  "fx_spotlight",
  "char_player_idle",
  "char_watcher_idle",
];

export function CityScene({
  fit = "contain",
  cast = { player: true, watchers: true, spotlight: true },
  still = false,
  dim = 0,
  className,
  children,
}: {
  fit?: "contain" | "cover";
  cast?: CityCast;
  still?: boolean;
  /** 0..1, a night0 veil over the scene for text that sits on it. */
  dim?: number;
  className?: string;
  children?: ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  const [geo, setGeo] = useState({ css: 1, x: 0, y: 0, w: SCENE_W, ox: 0 });

  // Integer scale from device pixels, so the canvas maps 1:1 to the screen.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      const dpr = window.devicePixelRatio || 1;
      const { width, height } = box.getBoundingClientRect();
      const sx = (width * dpr) / SCENE_W;
      const sy = (height * dpr) / SCENE_H;
      const s = Math.max(1, Math.floor(fit === "cover" ? Math.max(sx, sy) : Math.min(sx, sy)));
      const css = s / dpr;
      // Wider than the scene: the layers tile sideways to fill the box, and
      // the composition (cast, landmarks' anchor) stays centred.
      const w = Math.max(SCENE_W, Math.ceil(width / css));
      const ox = Math.floor((w - SCENE_W) / 2);
      const x = Math.round((width - w * css) / 2);
      // cover crops from the top: the bridge and the people stay in view
      const y = fit === "cover" ? Math.round(height - SCENE_H * css) : Math.round((height - SCENE_H * css) / 2);
      setGeo({ css, x, y, w, ox });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [fit]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const imgs = new Map<SpriteName, HTMLImageElement>();
    let raf = 0;
    let alive = true;
    const animate = !(still || reduced);
    const W = geo.w;
    const OX = geo.ox;

    const draw = (t: number) => {
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#08001e";
      ctx.fillRect(0, 0, W, SCENE_H);
      const at = (name: SpriteName, phase = 0) => {
        const d = sprite(name);
        if (!animate || d.frames < 2 || !d.fps) return 0;
        return Math.floor(((t + phase) * d.fps) / 1000) % d.frames;
      };
      const blit = (name: SpriteName, f: number, x: number, y: number) => {
        const img = imgs.get(name);
        if (!img) return;
        const d = sprite(name);
        ctx.drawImage(img, f * d.w, 0, d.w, d.h, x, y, d.w, d.h);
      };
      for (const l of LAYERS) {
        const d = sprite(l.name);
        const off = animate ? Math.floor((t / 1000) * l.speed) % d.w : 0;
        for (let x = ((OX - off) % d.w) - d.w; x < W; x += d.w) {
          const centre = x === OX - off;
          const name = l.fill && !centre ? l.fill : l.name;
          blit(name, at(name), x, l.y);
        }
      }
      if (cast.spotlight) {
        const d = sprite("fx_spotlight");
        blit("fx_spotlight", 0, OX + SCENE_W / 2 - d.w / 2, 284 - d.h);
      }
      if (cast.watchers) {
        blit("char_watcher_idle", at("char_watcher_idle", 300), OX + 36, 259);
        blit("char_watcher_idle", at("char_watcher_idle", 900), OX + 128, 259);
      }
      if (cast.player) blit("char_player_idle", at("char_player_idle"), OX + 82, 259);
    };

    const loop = (t: number) => {
      if (!alive) return;
      draw(t);
      if (animate && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const onVisible = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(loop);
    };

    Promise.all(
      NAMES.map(
        (name) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => resolve();
            img.onerror = () => resolve();
            img.src = spriteUrl(sprite(name));
            imgs.set(name, img);
          }),
      ),
    ).then(() => {
      if (alive) raf = requestAnimationFrame(loop);
    });
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [still, reduced, cast.player, cast.watchers, cast.spotlight, geo.w, geo.ox]);

  return (
    <div
      ref={boxRef}
      className={cn("relative overflow-hidden bg-void", className)}
      style={
        {
          "--px": `${geo.css}px`,
          "--scene-x": `${geo.x + geo.ox * geo.css}px`,
          "--scene-y": `${geo.y}px`,
        } as React.CSSProperties
      }
    >
      <canvas
        ref={canvasRef}
        width={geo.w}
        height={SCENE_H}
        aria-hidden
        className="pixelated absolute"
        style={{
          left: geo.x,
          top: geo.y,
          width: geo.w * geo.css,
          height: SCENE_H * geo.css,
        }}
      />
      {dim > 0 ? (
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-void" style={{ opacity: dim }} />
      ) : null}
      {children}
    </div>
  );
}
