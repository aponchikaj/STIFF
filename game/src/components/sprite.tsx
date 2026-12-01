import type { CSSProperties } from "react";
import { sprite, spriteUrl, type SpriteName } from "@/lib/sprites";
import { cn } from "@/lib/utils";

/**
 * One pixel asset, at a whole-number scale.
 *
 * The strip is a CSS background and the animation is `steps()` on its
 * position: no JS per frame, and the compositor does the work. `scale` must
 * be an integer — a pixel drawn at 2.5x is a blurred pixel. Under reduced
 * motion the global rule in globals.css stops the animation on frame one.
 *
 * Decorative by default (`aria-hidden`); pass `label` when the sprite
 * carries meaning on its own (a lone heart, an opal price).
 */
export function Sprite({
  name,
  scale = 2,
  frame,
  play = true,
  label,
  className,
  style,
}: {
  name: SpriteName;
  scale?: number;
  /** Show one frame, unanimated. */
  frame?: number;
  play?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const def = sprite(name);
  const s = Math.max(1, Math.round(scale));
  const w = def.w * s;
  const h = def.h * s;
  const animated = play && frame === undefined && def.frames > 1 && def.fps > 0;
  const shown = frame ?? 0;

  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("pixelated inline-block shrink-0", animated && "sprite-play", className)}
      style={
        {
          width: w,
          height: h,
          backgroundImage: `url(${spriteUrl(def)})`,
          backgroundRepeat: "no-repeat",
          backgroundSize: `${w * def.frames}px ${h}px`,
          backgroundPosition: `${-shown * w}px 0`,
          // A loop jumps off the end and wraps; a one-shot lands on its last
          // frame and holds it (jump-none, fill forwards).
          "--sprite-end": `${-w * (def.loop ? def.frames : def.frames - 1)}px`,
          "--sprite-timing": `steps(${def.frames}, ${def.loop ? "jump-end" : "jump-none"})`,
          "--sprite-duration": `${(def.frames / Math.max(def.fps, 1)) * 1000}ms`,
          "--sprite-iterations": def.loop ? "infinite" : "1",
          ...style,
        } as CSSProperties
      }
    />
  );
}
