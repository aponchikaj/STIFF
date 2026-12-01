"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { Sprite } from "@/components/sprite";
import { Empty, ErrorNote, Loading, Screen } from "@/components/ui";
import {
  useAuthState,
  useLeaderboard,
  usePlayerSearch,
  useStanding,
} from "@/lib/queries";
import { useDebounced } from "@/lib/hooks";
import { cn, formatNumber } from "@/lib/utils";

/**
 * `/board`: the high-score table.
 *
 * Two things the backend is explicit about and the design has to honour.
 *
 * **The board ranks and never cuts.** `eliminationByRank` is false: no
 * position ends anyone's season. So last place is rendered the same as any
 * other row: no red, no warning, no "danger zone". Inventing a drop line
 * would be inventing a rule.
 *
 * **Ties break on who got there first,** which is why two rows can show the
 * same Nerve with different ranks and that is correct, not a bug.
 *
 * Your own row is pinned above the list rather than only highlighted in
 * it: at rank 140 the highlight is three screens down.
 */

const BTN =
  "inline-flex min-h-11 items-center justify-center bg-surface-3 px-4 font-pixel text-[18px] uppercase leading-5 tracking-[0.04em] text-ink frame-step transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:text-ink-faint";

export default function BoardPage() {
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const debounced = useDebounced(query, 300);

  const { isSignedIn } = useAuthState();
  const board = useLeaderboard({ page, pageSize: 25 });
  const standing = useStanding();
  const search = usePlayerSearch(debounced);

  const searching = debounced.trim().length >= 2;
  const myHandle = isSignedIn ? standing.data?.handle : undefined;

  return (
    <main className="pb-[max(2rem,env(safe-area-inset-bottom))]">
      <Screen width="md" className="flex flex-col gap-6 py-4 sm:py-8">
        <header className="flex flex-col gap-2">
          <h1 className="font-display text-[48px] uppercase leading-[42px] text-ink">
            High scores
          </h1>
          <p className="font-body text-[16px] leading-[22px] text-ink-muted">
            Ranked by Nerve. Ties go to whoever got there first. Nobody is cut
            for a low rank.
          </p>
        </header>

        {/* your standing, pinned */}
        {isSignedIn && standing.data ? <YourStanding /> : null}

        {/* search */}
        <div className="flex min-h-11 items-center gap-3 border-2 border-surface-3 bg-surface-2 px-3 frame-step focus-within:border-pink">
          <Icon name="search" size="xs" className="opacity-70" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a player"
            maxLength={24}
            aria-label="Find a player"
            className="min-h-11 w-full bg-transparent font-body text-[16px] text-ink outline-none placeholder:text-ink-faint"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="flex size-11 shrink-0 items-center justify-center"
            >
              <Icon name="close" size="xs" />
            </button>
          ) : null}
        </div>

        {/* results */}
        {searching ? (
          search.isLoading ? (
            <Loading label="SEARCHING" />
          ) : search.isError ? (
            <ErrorNote>Search is down. Try again in a moment.</ErrorNote>
          ) : (search.data?.length ?? 0) === 0 ? (
            <Empty icon="search" title="Nobody by that name">
              Watchers are not searchable. They chose the audience.
            </Empty>
          ) : (
            <ul className="flex flex-col gap-2">
              {search.data?.map((player) => (
                <Row
                  key={player.handle}
                  rank={player.rank ?? 0}
                  handle={player.handle}
                  nerve={player.nerve}
                  cheater={player.status === "cheater"}
                  me={myHandle === player.handle}
                />
              ))}
            </ul>
          )
        ) : board.isLoading ? (
          <Loading label="READING THE BOARD" />
        ) : board.isError ? (
          <div className="flex flex-col items-start gap-3">
            <ErrorNote>The board could not be loaded. Check your connection and retry.</ErrorNote>
            <button type="button" onClick={() => void board.refetch()} className={BTN}>
              Retry
            </button>
          </div>
        ) : (board.data?.rows.length ?? 0) === 0 ? (
          <Empty icon="trophy" title="Nobody on the board yet">
            The first hand-in to be judged puts someone here.
          </Empty>
        ) : (
          <>
            <ol className="flex flex-col gap-2" aria-label="Leaderboard">
              {board.data?.rows.map((row) => (
                <Row
                  key={row.handle}
                  rank={row.rank}
                  handle={row.handle}
                  nerve={row.nerve}
                  hearts={{ remaining: row.heartsRemaining, total: row.heartsTotal }}
                  me={myHandle === row.handle}
                />
              ))}
            </ol>

            <Pager
              page={board.data?.page ?? 1}
              pageSize={board.data?.pageSize ?? 25}
              total={board.data?.total ?? 0}
              onPage={setPage}
            />
          </>
        )}
      </Screen>
    </main>
  );
}

/* ------------------------------------------------------------ your row */

function YourStanding() {
  const standing = useStanding();
  const data = standing.data;
  if (!data) return null;

  if (!data.onBoard) {
    return (
      <div className="border-2 border-pink bg-surface-2 px-4 py-3 frame-step">
        <p className="font-body text-[16px] leading-[22px] text-ink">
          {data.status === "cheater"
            ? "You were marked a cheater, so you are off the board for this season."
            : "You are not on the board yet. A hand-in has to be judged first."}
        </p>
      </div>
    );
  }

  return (
    <section aria-label="Your standing" className="flex flex-col gap-2">
      <h2 className="font-label text-[14px] text-ink-muted">
        You are {formatNumber(data.rank ?? 0)} of {formatNumber(data.total)}
      </h2>
      <ul>
        <Row
          rank={data.rank ?? 0}
          handle={data.handle}
          nerve={data.nerve}
          hearts={{ remaining: data.heartsRemaining, total: data.heartsTotal }}
          me
          pinned
        />
      </ul>
    </section>
  );
}

/* ---------------------------------------------------------------- rows */

/** Podium marks: pink, gold, ice. Colour plus the number, never colour alone. */
const PODIUM: Record<number, string> = {
  1: "bg-pink text-void",
  2: "bg-caution text-void",
  3: "bg-cyan text-void",
};

function Row({
  rank,
  handle,
  nerve,
  hearts,
  me = false,
  pinned = false,
  cheater = false,
}: {
  rank: number;
  handle: string;
  nerve: number;
  hearts?: { remaining: number; total: number };
  me?: boolean;
  pinned?: boolean;
  cheater?: boolean;
}) {
  const Wrapper = pinned ? "div" : "li";
  return (
    <Wrapper>
      <Link
        href={`/u/${encodeURIComponent(handle)}`}
        className={cn(
          "grid min-h-14 grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-3 border-2 px-3 py-2 frame-step transition-colors hover:bg-surface-3",
          me ? "border-pink bg-surface-3" : "border-surface-2 bg-surface-2",
        )}
        aria-label={`${rank > 0 ? `Rank ${rank}, ` : ""}${handle}, Nerve ${formatNumber(nerve)}${me ? ", you" : ""}`}
      >
        <span
          className={cn(
            "flex h-9 items-center justify-center font-display text-[24px] leading-none tabular-nums",
            PODIUM[rank] ?? "text-ink-muted",
          )}
        >
          {rank > 0 ? rank : "-"}
        </span>

        <span className="flex min-w-0 flex-col gap-1">
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate font-pixel text-[20px] uppercase leading-5 tracking-[0.04em] text-ink">
              {handle}
            </span>
            {me ? (
              <span className="shrink-0 bg-pink px-1.5 font-pixel text-[14px] uppercase leading-4 text-void">
                You
              </span>
            ) : null}
            {cheater ? (
              <span className="shrink-0 font-body text-[14px] text-heart">Cheater</span>
            ) : null}
          </span>
          {hearts ? <HeartRow remaining={hearts.remaining} total={hearts.total} /> : null}
        </span>

        <span className="flex items-center gap-1.5">
          <Sprite name="icon_nerve" scale={1} />
          <span className="font-display text-[28px] leading-none tabular-nums text-ink">
            {formatNumber(nerve)}
          </span>
        </span>
      </Link>
    </Wrapper>
  );
}

function HeartRow({ remaining, total }: { remaining: number; total: number }) {
  const t = Math.max(0, total);
  const r = Math.min(Math.max(0, remaining), t);
  return (
    <span className="flex items-center" role="img" aria-label={`${r} of ${t} hearts`}>
      {Array.from({ length: t }, (_, i) => (
        <Sprite key={i} name={i < r ? "heart_full" : "heart_empty"} scale={1} />
      ))}
    </span>
  );
}

function Pager({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;

  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-4 pt-2">
      <button type="button" className={BTN} disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Back
      </button>
      <span className="font-body text-[16px] tabular-nums text-ink-muted">
        Page {page} of {pages}
      </span>
      <button type="button" className={BTN} disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </button>
    </nav>
  );
}
