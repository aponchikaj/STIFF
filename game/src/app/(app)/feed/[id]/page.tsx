"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { CommentThread } from "@/components/comments";
import {
  FeedTaskDetails,
  FeedTaskTitle,
  LikeButton,
  PlayerAvatar,
  VerdictChip,
} from "@/components/feed-task";
import { Icon } from "@/components/icon";
import { BackLink } from "@/components/nav";
import { Sprite } from "@/components/sprite";
import { Body, Empty, Loading, Rule, Screen } from "@/components/ui";
import { useAuthState, useFeedItem, useToggleLike } from "@/lib/queries";
import { cn, formatAgo, formatCompact } from "@/lib/utils";

/**
 * One hand-in: the dare it was proof of, the media at its own shape, and
 * its comments. Same pieces as the reel (avatar, verdict chip, likes) in a
 * reading layout.
 *
 * The thread is `CommentThread`, shared with the sheet that opens over the
 * feed; the cheater notice and the delete rule live there, once.
 */
export default function FeedItemPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";

  const item = useFeedItem(id);
  const like = useToggleLike();
  const { isSignedIn } = useAuthState();

  if (item.isLoading) {
    return (
      <Screen width="md">
        <Loading />
      </Screen>
    );
  }

  if (item.isError || !item.data) {
    return (
      <Screen width="md">
        <BackLink href="/feed" />
        <Empty icon="warning" title="Not here">
          This hand-in was taken down, or never existed. Head back to the feed
          for what is live.
        </Empty>
      </Screen>
    );
  }

  const data = item.data;
  const cheater = data.player.status === "cheater";

  return (
    <main>
      <Screen width="md" className="flex flex-col gap-5 py-3">
        <BackLink href="/feed">Back to feed</BackLink>

        {/* who */}
        <header className="flex flex-wrap items-center gap-x-3 gap-y-2 bg-surface px-3 py-1 frame-step">
          <Link
            href={`/u/${encodeURIComponent(data.player.handle)}`}
            className="flex min-h-11 min-w-0 items-center gap-2"
          >
            <PlayerAvatar cheater={cheater} scale={2} />
            <span
              className={cn(
                "truncate font-pixel text-[14px] uppercase tracking-[0.04em]",
                cheater ? "text-heart" : "text-ink",
              )}
            >
              @{data.player.handle}
            </span>
          </Link>
          {cheater ? (
            <span className="font-pixel text-[12px] uppercase tracking-[0.04em] text-heart">
              Cheater
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <Sprite name="icon_nerve" scale={1} />
              <span className="font-pixel text-[14px] tabular-nums text-cyan">
                {formatCompact(data.player.nerve)}
              </span>
            </span>
          )}
          <span className="font-body text-[14px] text-ink-muted">
            Day {data.day} · {formatAgo(data.publishedAt)}
          </span>
          <VerdictChip publishedAt={data.publishedAt} className="ml-auto" />
        </header>

        {/* the dare */}
        {data.task ? <FeedTaskTitle task={data.task} day={data.day} size="lg" /> : null}

        {/* the proof: its own aspect ratio, untouched; the frame is outside it */}
        <div className="border-2 border-surface-3 bg-void">
          {data.mediaUrl ? (
            data.kind === "video" ? (
              <video
                src={data.mediaUrl}
                controls
                autoPlay
                muted
                loop
                playsInline
                className="mx-auto block max-h-[70dvh] w-full object-contain"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={data.mediaUrl}
                alt={data.caption ?? `Hand-in by ${data.player.handle}`}
                className="mx-auto block max-h-[70dvh] w-full object-contain"
              />
            )
          ) : (
            <div className="flex h-56 flex-col items-center justify-center gap-3">
              <Icon name="warning" size="lg" className="opacity-40" />
              <p className="font-body text-[16px] text-ink-muted">This proof could not be loaded.</p>
            </div>
          )}
        </div>

        {data.caption ? <Body className="text-ink">{data.caption}</Body> : null}

        {data.task ? <FeedTaskDetails task={data.task} defaultOpen /> : null}

        <div className="flex flex-wrap items-center gap-x-2">
          <LikeButton
            count={data.likeCount}
            likedByMe={data.likedByMe}
            signedIn={isSignedIn}
            returnTo={`/feed/${id}`}
            onToggle={() => like.mutate(data.id)}
          />
          <span className="inline-flex min-h-11 items-center gap-2 px-2 font-pixel text-[14px] tabular-nums text-ink-muted">
            <Icon name="chat" size="sm" />
            <span className="sr-only">Comments</span>
            {formatCompact(data.commentCount)}
          </span>
          <span className="ml-auto inline-flex min-h-11 items-center gap-2 px-2 font-pixel text-[14px] tabular-nums text-ink-muted">
            <Icon name="send" size="sm" />
            <span className="sr-only">Shares</span>
            {formatCompact(data.shareCount)}
          </span>
        </div>

        <Rule />

        <CommentThread attemptId={id} count={data.commentCount} returnTo={`/feed/${id}`} />
      </Screen>
    </main>
  );
}
