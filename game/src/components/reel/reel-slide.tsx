"use client";

/**
 * One post in the reel.
 *
 * Layout, top to bottom, one column (max 560px, centred on desktop):
 *   HUD bar     avatar, handle, verdict chip with the vote clock
 *   media       the proof at its own aspect ratio, contain, never filtered
 *   dare panel  solid night panel: the dare, caption, likes / comments /
 *               share, and the checklist one tap away
 *
 * Everything but the media sits on solid panels. Nothing is drawn over the
 * proof except the transient pause control, the mute button and the
 * progress line, which sit on the frame's edge.
 *
 * Touch: tap pauses / plays, double-tap likes (never unlikes). Playback is
 * driven by `active` from the reel: only the clip on screen plays.
 */

import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  FeedTaskDetails,
  LikeButton,
  PlayerAvatar,
  VerdictChip,
} from "@/components/feed-task";
import { Icon } from "@/components/icon";
import { Sprite } from "@/components/sprite";
import type { FeedItem, SeasonDay } from "@/lib/api";
import { usePrefersReducedMotion } from "@/lib/hooks";
import { useAuthState, useRecordShare, useToggleLike } from "@/lib/queries";
import { setReelMuted, useReelMuted, type ChromeInsets } from "@/lib/reel-state";
import { cn, formatAgo, formatCompact } from "@/lib/utils";

const OPAL: Record<SeasonDay, string> = { 1: "001", 2: "002", 3: "003" };
const DOUBLE_TAP_MS = 280;

export function ReelSlide({
  item,
  active,
  activation,
  near,
  insets,
  desktop,
  onComments,
}: {
  item: FeedItem;
  /** On screen now: plays. */
  active: boolean;
  /** Bumped each time this slide becomes active; a pause is per visit. */
  activation: number;
  /** Next to the active slide: worth preloading. */
  near: boolean;
  insets: ChromeInsets;
  desktop: boolean;
  onComments: (item: FeedItem) => void;
}) {
  const router = useRouter();
  const { isSignedIn } = useAuthState();
  const like = useToggleLike();
  const muted = useReelMuted();
  const reduced = usePrefersReducedMotion();

  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  const [pausedOn, setPausedOn] = useState<number | null>(null);
  const paused = pausedOn === activation;
  const [blocked, setBlocked] = useState(false);
  const [hearts, setHearts] = useState<{ id: number; x: number; y: number }[]>([]);
  const [taskOpen, setTaskOpen] = useState(false);
  const [captionOpen, setCaptionOpen] = useState(false);

  const isVideo = item.kind === "video" && Boolean(item.mediaUrl);
  const cheater = item.player.status === "cheater";
  const returnTo = `/feed?v=${item.id}`;

  /* ---------------------------------------------------------- playback */

  useEffect(() => {
    const v = video.current;
    if (v) v.muted = muted;
  }, [muted]);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (active && !paused) {
      v.muted = muted;
      v.play().then(
        () => setBlocked(false),
        // Autoplay refused: show a play button, not a frozen first frame.
        () => setBlocked(true),
      );
    } else {
      v.pause();
      if (!active) v.currentTime = 0;
    }
    // `muted` has its own effect; a mute toggle must not re-run play().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, paused]);

  // Progress line written straight to the DOM; 60 React renders a second
  // for a 2px line would be the slowest thing on the screen.
  useEffect(() => {
    if (!active || !isVideo) return;
    let raf = 0;
    const step = () => {
      const v = video.current;
      if (v && bar.current && v.duration > 0) {
        bar.current.style.transform = `scaleX(${v.currentTime / v.duration})`;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active, isVideo]);

  /* -------------------------------------------------------------- taps */

  const lastTap = useRef(-Infinity);
  const heartId = useRef(0);
  const tapTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(tapTimer.current), []);

  function onTap(event: React.MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const now = event.timeStamp;

    if (now - lastTap.current < DOUBLE_TAP_MS) {
      window.clearTimeout(tapTimer.current);
      lastTap.current = -Infinity;
      burst(x, y);
      return;
    }
    lastTap.current = now;
    tapTimer.current = window.setTimeout(() => {
      if (blocked) {
        setBlocked(false);
        void video.current?.play().catch(() => setBlocked(true));
        return;
      }
      setPausedOn(paused ? null : activation);
    }, DOUBLE_TAP_MS);
  }

  function burst(x: number, y: number) {
    if (!isSignedIn) {
      router.push(`/login?next=${encodeURIComponent(returnTo)}`);
      return;
    }
    heartId.current += 1;
    const id = heartId.current;
    setHearts((h) => [...h, { id, x, y }]);
    window.setTimeout(() => setHearts((all) => all.filter((hh) => hh.id !== id)), 700);
    // Double-tap likes; it never unlikes. The like button is for that.
    if (!item.likedByMe) like.mutate(item.id);
  }

  /* ------------------------------------------------------------- media */

  const mediaClass = "absolute inset-0 size-full object-contain";
  const media = item.mediaUrl ? (
    isVideo ? (
      <video
        ref={video}
        src={item.mediaUrl}
        muted
        loop
        playsInline
        preload={active || near ? "auto" : "none"}
        className={mediaClass}
      />
    ) : (
      // User media on an unknown host; next/image would need every bucket
      // whitelisted and buys nothing here.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={item.mediaUrl}
        alt={item.caption ?? `Hand-in by ${item.player.handle}`}
        loading={active || near ? "eager" : "lazy"}
        className={mediaClass}
      />
    )
  ) : (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
      <Sprite name="heart_break" frame={0} scale={4} />
      <p className="font-body text-[16px] text-ink-muted">This proof could not be loaded.</p>
    </div>
  );

  return (
    <section
      data-reel-id={item.id}
      aria-label={`Post by ${item.player.handle}`}
      className="flex h-dvh w-full justify-center bg-void"
      style={{
        paddingTop: insets.top,
        paddingBottom: desktop ? insets.bottom + 12 : insets.bottom,
      }}
    >
      <div className="flex h-full w-full max-w-[560px] flex-col">
        {/* HUD bar */}
        <div className="flex min-h-12 items-center gap-2 bg-surface px-3 py-1">
          <Link
            href={`/u/${encodeURIComponent(item.player.handle)}`}
            className="flex min-h-11 min-w-0 items-center gap-2"
          >
            <PlayerAvatar cheater={cheater} scale={2} />
            <span
              className={cn(
                "truncate font-pixel text-[14px] uppercase tracking-[0.04em]",
                cheater ? "text-heart" : "text-ink",
              )}
            >
              @{item.player.handle}
            </span>
          </Link>
          {cheater ? (
            <span className="font-pixel text-[12px] uppercase tracking-[0.04em] text-heart">
              Cheater
            </span>
          ) : null}
          <span className="font-body text-[12px] text-ink-muted">{formatAgo(item.publishedAt)}</span>
          <VerdictChip publishedAt={item.publishedAt} className="ml-auto shrink-0" />
        </div>

        {/* the proof, in a pixel frame outside its own rectangle */}
        <div className="min-h-0 flex-1 border-y-2 border-surface-3 bg-void">
          <div className="relative size-full overflow-hidden">
            {media}

            {/* tap layer: pause, double-tap like */}
            <div className="absolute inset-0" onClick={onTap} aria-hidden />

            {isVideo && (paused || blocked) ? (
              <button
                type="button"
                onClick={() => {
                  if (blocked) {
                    setBlocked(false);
                    void video.current?.play().catch(() => setBlocked(true));
                  } else {
                    setPausedOn(null);
                  }
                }}
                className="absolute left-1/2 top-1/2 flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center bg-surface font-pixel text-[20px] text-ink frame-step"
                aria-label="Play"
              >
                ▶
              </button>
            ) : null}

            {hearts.map((h) => (
              <motion.span
                key={h.id}
                className="pointer-events-none absolute"
                style={{ left: h.x - 32, top: h.y - 32 }}
                initial={{ opacity: 1, y: 0 }}
                animate={{ opacity: 0, y: reduced ? 0 : -36 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
              >
                <Sprite name="heart_full" frame={0} scale={4} />
              </motion.span>
            ))}

            {isVideo ? (
              <button
                type="button"
                onClick={() => setReelMuted(!muted)}
                aria-label={muted ? "Unmute" : "Mute"}
                aria-pressed={!muted}
                className="absolute right-2 top-2 flex size-11 items-center justify-center bg-surface/90 frame-step"
              >
                <Speaker muted={muted} />
              </button>
            ) : null}

            {isVideo ? (
              <div className="absolute inset-x-0 bottom-0 h-0.5 bg-surface-3">
                <div
                  ref={bar}
                  className="h-full origin-left bg-pink"
                  style={{ transform: "scaleX(0)" }}
                />
              </div>
            ) : null}
          </div>
        </div>

        {/* dare panel */}
        <div className="flex max-h-[44%] flex-col gap-2 overflow-y-auto bg-surface px-3 pb-2 pt-3">
          {item.task ? (
            <>
              <p className="font-body text-[16px] font-semibold leading-[22px] text-ink">
                <span className="mr-2 font-pixel text-[12px] font-normal uppercase tracking-[0.04em] text-opal">
                  Opal {OPAL[item.day]}
                </span>
                {item.task.title}
              </p>
              {taskOpen ? <FeedTaskDetails task={item.task} defaultOpen /> : null}
            </>
          ) : null}
          {item.caption ? (
            <button
              type="button"
              onClick={() => setCaptionOpen((v) => !v)}
              className={cn(
                "text-left font-body text-[16px] leading-[22px] text-ink-muted",
                !captionOpen && "line-clamp-2",
              )}
            >
              {item.caption}
            </button>
          ) : null}

          <div className="flex flex-wrap items-center gap-x-1">
            <LikeButton
              count={item.likeCount}
              likedByMe={item.likedByMe}
              signedIn={isSignedIn}
              returnTo={returnTo}
              onToggle={() => like.mutate(item.id)}
            />
            <button
              type="button"
              onClick={() => onComments(item)}
              aria-label={`Comments, ${item.commentCount}`}
              className="inline-flex min-h-11 min-w-11 items-center gap-2 px-2 font-pixel text-[14px] tabular-nums text-ink transition-colors hover:text-pink-soft"
            >
              <Icon name="chat" size="sm" />
              {formatCompact(item.commentCount)}
            </button>
            <ShareButton item={item} />
            {item.task ? (
              <button
                type="button"
                onClick={() => setTaskOpen((v) => !v)}
                aria-expanded={taskOpen}
                className="ml-auto inline-flex min-h-11 items-center px-2 font-pixel text-[12px] uppercase tracking-[0.04em] text-cyan transition-colors hover:text-ink"
              >
                {taskOpen ? "Hide dare" : "Dare details"}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================================ parts */

/** A pixel speaker, crisp at any size. */
function Speaker({ muted }: { muted: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={20}
      height={20}
      shapeRendering="crispEdges"
      aria-hidden
      className="text-ink"
    >
      <rect x="2" y="6" width="3" height="4" fill="currentColor" />
      <rect x="5" y="5" width="1" height="6" fill="currentColor" />
      <rect x="6" y="4" width="1" height="8" fill="currentColor" />
      <rect x="7" y="3" width="1" height="10" fill="currentColor" />
      {muted ? (
        <g className="text-heart" fill="currentColor">
          <rect x="10" y="5" width="1" height="1" />
          <rect x="11" y="6" width="1" height="1" />
          <rect x="12" y="7" width="1" height="2" />
          <rect x="11" y="9" width="1" height="1" />
          <rect x="10" y="10" width="1" height="1" />
          <rect x="13" y="6" width="1" height="1" />
          <rect x="14" y="5" width="1" height="1" />
          <rect x="13" y="9" width="1" height="1" />
          <rect x="14" y="10" width="1" height="1" />
        </g>
      ) : (
        <g fill="currentColor">
          <rect x="10" y="6" width="1" height="4" />
          <rect x="12" y="4" width="1" height="8" />
          <rect x="14" y="2" width="1" height="12" />
        </g>
      )}
    </svg>
  );
}

/**
 * Share: the OS sheet on a phone, copy the link elsewhere. A cancelled
 * sheet is not counted.
 */
function ShareButton({ item }: { item: FeedItem }) {
  const record = useRecordShare();
  const [copied, setCopied] = useState(false);

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: "STIFF", url: item.shareUrl });
      } else {
        await navigator.clipboard.writeText(item.shareUrl);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      }
    } catch {
      return;
    }
    record.mutate(item.id);
  }

  return (
    <button
      type="button"
      onClick={() => void share()}
      aria-label="Share"
      className="inline-flex min-h-11 min-w-11 items-center gap-2 px-2 font-pixel text-[14px] tabular-nums text-ink transition-colors hover:text-pink-soft"
    >
      <Icon name="send" size="sm" />
      {copied ? "Copied" : formatCompact(item.shareCount)}
    </button>
  );
}
