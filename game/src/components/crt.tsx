/**
 * The tube, retired.
 *
 * The pixel redesign drew its own scanlines into the art, and BUILD-RULES
 * says players' proof photos and videos are never scanlined or covered by
 * effects. A fixed full-screen overlay cannot honour that (it sits over the
 * feed's media), and it also dulled body text. So the root layout no longer
 * mounts it. The export stays, rendering nothing, so a stray import does not
 * break; delete it with the next sweep.
 */
export function CrtOverlay() {
  return null;
}

/**
 * The cyan haze that sits behind a hero.
 *
 * On a pure-black page a big glowing wordmark has nothing to glow *onto*,
 * so the bloom stops dead at the letterforms. This puts a soft field of
 * light behind it for the glow to land in. Purely atmospheric — place it
 * behind content, never over it.
 */
export function Haze({
  className,
  intensity = "md",
}: {
  className?: string;
  intensity?: "sm" | "md" | "lg";
}) {
  const alpha = { sm: 0.07, md: 0.13, lg: 0.22 }[intensity];

  return (
    <div
      aria-hidden
      className={className ?? "pointer-events-none absolute inset-0 -z-10"}
      style={{
        background: `radial-gradient(ellipse 70% 55% at 50% 45%, rgb(67 223 255 / ${alpha}) 0%, transparent 70%)`,
      }}
    />
  );
}
