"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { TradingCard } from "@/components/me/trading-card";
import { BackLink } from "@/components/nav";
import { Sprite } from "@/components/sprite";
import { Empty, Loading, Screen } from "@/components/ui";
import type { FeedItem } from "@/lib/api";
import { useFeedItems, usePlayerSearch } from "@/lib/queries";
import { formatCompact } from "@/lib/utils";

/**
 * `/u/<handle>` — a player, from the feed's avatar or their @handle.
 *
 * Their trading card (Nerve, rank, status) and a grid of what
 * they handed in. Tapping a post opens the reel on it, filtered to them,
 * so swiping carries on through their posts rather than everyone's.
 */
export default function PlayerPage() {
  const params = useParams<{ handle: string }>();
  const handle = decodeURIComponent(params?.handle ?? "");

  const search = usePlayerSearch(handle);
  const posts = useFeedItems({ player: handle, limit: 24 });

  const player =
    search.data?.find((p) => p.handle.toLowerCase() === handle.toLowerCase()) ?? null;
  const fromPosts = posts.items[0]?.player ?? null;
  const shownHandle = player?.handle ?? fromPosts?.handle ?? handle;
  const nerve = player?.nerve ?? fromPosts?.nerve ?? null;
  const status = player?.status ?? fromPosts?.status ?? "active";

  const loading = posts.isLoading || (search.isLoading && handle.length >= 2);
  const unknown = !loading && !player && posts.items.length === 0;

  return (
    <main className="pb-[max(2rem,env(safe-area-inset-bottom))]">
      <Screen width="md" className="flex flex-col gap-6 py-4">
        <BackLink href="/feed">Feed</BackLink>

        {loading ? (
          <Loading label="FINDING THEM" />
        ) : unknown ? (
          <Empty icon="profile" title="No such player">
            Nobody plays under @{handle} this season.
          </Empty>
        ) : (
          <>
            <TradingCard
              handle={shownHandle}
              role="player"
              status={status}
              nerve={nerve}
              rank={player?.rank ?? null}
              reason={
                status === "cheater"
                  ? "Marked a cheater this season. Their Nerve is zero and they are off the board."
                  : status === "demoted"
                    ? "No longer playing. The season moved them to the audience."
                    : null
              }
            />

            {/* what they handed in */}
            <section aria-label="Their posts" className="flex flex-col gap-3">
              <h2 className="font-display text-[28px] uppercase leading-none text-ink">
                Posts
                <span className="text-ink-muted">
                  {" "}
                  {posts.items.length}
                  {posts.hasNextPage ? "+" : ""}
                </span>
              </h2>
              {posts.items.length === 0 ? (
                <Empty icon="video" title="No posts yet">
                  Nothing of theirs has been judged and published yet.
                </Empty>
              ) : (
                <div className="grid grid-cols-3 gap-1">
                  {posts.items.map((item) => (
                    <Tile key={item.id} item={item} handle={shownHandle} />
                  ))}
                </div>
              )}
            </section>

            {posts.hasNextPage ? (
              <button
                type="button"
                onClick={() => void posts.fetchNextPage()}
                disabled={posts.isFetchingNextPage}
                className="min-h-11 self-center bg-surface-3 px-6 font-pixel text-[18px] uppercase tracking-[0.04em] text-ink frame-step hover:bg-surface-2 disabled:opacity-40"
              >
                {posts.isFetchingNextPage ? "Loading" : "More posts"}
              </button>
            ) : null}
          </>
        )}
      </Screen>
    </main>
  );
}

/** One post as a 9:16 tile: its first frame untouched, task and likes under it. */
function Tile({ item, handle }: { item: FeedItem; handle: string }) {
  return (
    <Link
      href={`/feed?player=${encodeURIComponent(handle)}&v=${item.id}`}
      className="group flex flex-col gap-1"
      aria-label={item.task ? `${item.task.title} by ${handle}` : `Post by ${handle}`}
    >
      <span className="relative block aspect-[9/16] overflow-hidden bg-surface-3">
        {item.mediaUrl ? (
          item.kind === "video" ? (
            // `#t=0.1` asks for a frame a beat in, so the tile is not the
            // black first frame many phones record.
            <video
              src={`${item.mediaUrl}#t=0.1`}
              muted
              playsInline
              preload="metadata"
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.mediaUrl}
              alt=""
              loading="lazy"
              className="absolute inset-0 size-full object-cover"
            />
          )
        ) : null}
      </span>
      <span className="flex items-center justify-between gap-1 px-0.5 font-body text-[12px] leading-4 text-ink-muted">
        <span className="line-clamp-1 min-w-0">{item.task?.title ?? "Post"}</span>
        <span className="inline-flex shrink-0 items-center gap-0.5 tabular-nums">
          <Sprite name="heart_full" scale={1} />
          {formatCompact(item.likeCount)}
        </span>
      </span>
    </Link>
  );
}
