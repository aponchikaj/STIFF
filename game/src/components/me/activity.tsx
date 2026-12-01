"use client";

/**
 * The middle of /me: where to go, what happened, what you handed in.
 *
 *   Shortcuts  four plain links, the places a profile is a way into
 *   Inbox      the latest notifications, unread marked, one tap to open
 *   Hand-ins   everything you uploaded, as tiles, with where each one is
 */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import type { AttemptStatus, AttemptView } from "@/lib/api";
import type { IconName } from "@/lib/icons";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useMyAttempts,
  useMyReports,
  useNotifications,
} from "@/lib/queries";
import { cn, formatAgo, formatNumber } from "@/lib/utils";
import { Card } from "./header";

/* ============================================================ shortcuts */

export function Shortcuts({
  handle,
  coins,
}: {
  handle: string | null;
  coins: number | null;
}) {
  const reports = useMyReports();
  const filed = reports.data?.length ?? 0;

  const tiles: { href: string; icon: IconName; label: string; note?: string }[] = [
    { href: "/shop", icon: "cart", label: "Item shop", note: coins !== null ? `${formatNumber(coins)} coins` : undefined },
    { href: "/board", icon: "trophy", label: "High scores", note: "Where you stand" },
    handle
      ? { href: `/u/${encodeURIComponent(handle)}`, icon: "video", label: "Your posts", note: "As others see them" }
      : { href: "/feed", icon: "live", label: "Feed", note: "What got through" },
    { href: "/me/reports", icon: "warning", label: "Reports", note: filed ? `${filed} filed` : "None filed" },
  ];

  return (
    <nav aria-label="Shortcuts" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {tiles.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className="flex min-h-14 flex-col justify-center gap-0.5 border-2 border-surface-3 bg-surface-2 px-3 py-2 frame-step transition-colors hover:border-pink hover:bg-surface-3"
        >
          <span className="flex items-center gap-2">
            <Icon name={t.icon} size="xs" />
            <span className="font-pixel text-[18px] uppercase leading-5 tracking-[0.04em] text-ink">
              {t.label}
            </span>
          </span>
          {t.note ? <span className="truncate font-body text-[14px] text-ink-muted">{t.note}</span> : null}
        </Link>
      ))}
    </nav>
  );
}

/* ================================================================ inbox */

export function Inbox() {
  const router = useRouter();
  const inbox = useNotifications({ pageSize: 6 });
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();

  const items = inbox.data?.items ?? [];
  const unread = inbox.data?.unreadCount ?? 0;

  function open(n: (typeof items)[number]) {
    if (!n.readAt) markRead.mutate(n.id);
    if (n.link) router.push(n.link);
  }

  return (
    <Card>
      <div className="flex flex-col">
        <div className="flex items-center justify-between gap-3 px-3 pb-1 pt-3">
          <h2 className="flex items-center gap-2 font-display text-[28px] uppercase leading-none text-ink">
            Inbox
            {unread > 0 ? (
              <span className="min-w-6 bg-pink px-1.5 py-0.5 text-center font-pixel text-[16px] leading-4 tabular-nums text-void">
                {unread > 99 ? "99+" : unread}
                <span className="sr-only"> unread</span>
              </span>
            ) : null}
          </h2>
          {unread > 0 ? (
            <button
              type="button"
              onClick={() => markAll.mutate()}
              disabled={markAll.isPending}
              className="min-h-11 px-2 font-body text-[14px] text-opal underline underline-offset-4 disabled:opacity-40"
            >
              Mark all read
            </button>
          ) : null}
        </div>

        {inbox.isLoading ? (
          <p className="px-3 pb-4 font-pixel text-[16px] uppercase tracking-[0.04em] text-ink-muted">
            Reading <span className="animate-[blink_0.7s_steps(2,end)_infinite]">▮</span>
          </p>
        ) : inbox.isError ? (
          <p role="alert" className="px-3 pb-4 font-body text-[16px] leading-[22px] text-heart">
            The inbox could not be loaded. Try again in a moment.
          </p>
        ) : items.length === 0 ? (
          <p className="px-3 pb-4 font-body text-[16px] leading-[22px] text-ink-muted">
            Nothing yet. Verdicts on your hand-ins, coin payouts, lost hearts
            and what happened to your reports all land here.
          </p>
        ) : (
          <ul className="flex flex-col pb-1">
            {items.map((n) => (
              <li key={n.id} className="border-t-2 border-surface-3">
                <button
                  type="button"
                  onClick={() => open(n)}
                  className={cn(
                    "flex min-h-14 w-full items-start gap-3 px-3 py-3 text-left transition-colors hover:bg-surface-3",
                    !n.readAt && "bg-surface-3/60",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn("mt-2 size-2 shrink-0", n.readAt ? "bg-transparent" : "bg-pink")}
                  />
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className={cn("font-body text-[16px] leading-[22px]", n.readAt ? "text-ink-muted" : "text-ink")}>
                      {!n.readAt ? <span className="sr-only">Unread. </span> : null}
                      {n.title}
                    </span>
                    {n.body ? (
                      <span className="line-clamp-2 font-body text-[14px] leading-[20px] text-ink-muted">
                        {n.body}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 font-body text-[14px] tabular-nums text-ink-muted">
                    {formatAgo(n.createdAt)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

/* ============================================================== hand-ins */

const STATUS: Record<AttemptStatus, { word: string; cls: string }> = {
  awaiting_upload: { word: "Upload unfinished", cls: "bg-surface-3 text-ink" },
  submitted: { word: "Being judged", cls: "bg-caution text-void" },
  published: { word: "On the feed", cls: "bg-good text-void" },
  rejected: { word: "Rejected", cls: "bg-heart-dim text-ink" },
};

export function HandIns({ playing }: { playing: boolean }) {
  const attempts = useMyAttempts();
  const list = attempts.data ?? [];

  const counts = list.reduce(
    (acc, a) => ({ ...acc, [a.status]: (acc[a.status] ?? 0) + 1 }),
    {} as Partial<Record<AttemptStatus, number>>,
  );

  return (
    <section className="flex flex-col gap-3" aria-label="Your hand-ins">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <h2 className="font-display text-[28px] uppercase leading-none text-ink">
          Hand-ins{list.length ? <span className="text-ink-muted"> {list.length}</span> : null}
        </h2>
        {list.length ? (
          <span className="flex flex-wrap gap-x-3 gap-y-1 font-body text-[14px] text-ink-muted">
            {counts.published ? <span>{counts.published} on the feed</span> : null}
            {counts.submitted ? <span>{counts.submitted} being judged</span> : null}
            {counts.rejected ? <span>{counts.rejected} rejected</span> : null}
          </span>
        ) : null}
      </div>

      {attempts.isLoading ? (
        <p className="font-pixel text-[16px] uppercase tracking-[0.04em] text-ink-muted">Loading ▮</p>
      ) : attempts.isError ? (
        <p role="alert" className="font-body text-[16px] text-heart">
          Your hand-ins could not be loaded. Try again in a moment.
        </p>
      ) : list.length === 0 ? (
        <div className="flex flex-col items-start gap-3 border-2 border-surface-3 bg-surface-2 px-4 py-5 frame-step">
          <p className="font-body text-[16px] leading-[22px] text-ink-muted">
            {playing ? "Nothing handed in yet. Your first dare is waiting." : "Nothing handed in."}
          </p>
          {playing ? (
            <Link
              href="/play"
              className="inline-flex min-h-11 items-center font-body text-[16px] text-opal underline underline-offset-4"
            >
              Go to the opals
            </Link>
          ) : null}
        </div>
      ) : (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {list.map((a) => (
            <li key={a.id}>
              <AttemptTile attempt={a} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The proof, untouched, with its status written under it. */
function AttemptTile({ attempt }: { attempt: AttemptView }) {
  const status = STATUS[attempt.status];
  const dim = attempt.status === "rejected" ? "opacity-60" : "";
  const inner = (
    <>
      <span className="relative block aspect-[9/16] overflow-hidden bg-surface-3">
        {attempt.mediaUrl ? (
          attempt.kind === "video" ? (
            <video
              src={`${attempt.mediaUrl}#t=0.1`}
              muted
              playsInline
              preload="metadata"
              className={cn("absolute inset-0 size-full object-cover", dim)}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={attempt.mediaUrl}
              alt=""
              loading="lazy"
              className={cn("absolute inset-0 size-full object-cover", dim)}
            />
          )
        ) : (
          <span className="absolute inset-0 flex items-center justify-center">
            <Icon name={attempt.kind === "video" ? "video" : "camera"} size="sm" dim />
          </span>
        )}
      </span>
      <span className="mt-1 flex items-center justify-between gap-1 font-body text-[12px] leading-4 text-ink-muted">
        <span className="tabular-nums">Opal {String(attempt.day).padStart(3, "0")}</span>
        <span className="tabular-nums">{formatAgo(attempt.createdAt)}</span>
      </span>
      <span className={cn("mt-1 block px-1.5 py-1 text-center font-pixel text-[14px] uppercase leading-4 tracking-[0.04em]", status.cls)}>
        {status.word}
      </span>
    </>
  );

  // Only a published hand-in is on the feed; a link to anything else would
  // be a link to a 404.
  return attempt.status === "published" ? (
    <Link
      href={`/feed/${attempt.id}`}
      className="block transition-[filter] hover:brightness-110"
      aria-label={`Hand-in for opal ${attempt.day}, on the feed`}
    >
      {inner}
    </Link>
  ) : (
    <div aria-label={`Hand-in for opal ${attempt.day}: ${status.word}`} role="group">
      {inner}
    </div>
  );
}
