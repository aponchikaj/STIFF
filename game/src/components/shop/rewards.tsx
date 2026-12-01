"use client";

/**
 * The coin shop: what coins buy.
 *
 * Items in pixel frames, each saying whether *you* can have it: sold out, at
 * your limit, already yours, or how many coins short you are. An item opens
 * a sheet with the whole description and a buy button that asks twice. A
 * filter narrows the list to what the balance covers.
 */

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { Sheet } from "@/components/sheet";
import { Empty, ErrorNote, Loading } from "@/components/ui";
import type { ApiError, ShopItemView } from "@/lib/api";
import { useAuthState, useBuy, useShopItems } from "@/lib/queries";
import { cn, formatNumber } from "@/lib/utils";
import { ACTION_LINK, Bought, CoinPrice, ConfirmButton, QUIET_LINK } from "./parts";

type Standing =
  | { kind: "sold-out" }
  | { kind: "limit" }
  | { kind: "short"; need: number }
  | { kind: "ok" }
  | { kind: "unknown" };

/** Where the reader stands with an item, the one fact every card leads with. */
function standingFor(item: ShopItemView, balance: number | null): Standing {
  if (item.soldOut) return { kind: "sold-out" };
  if (item.perPersonLimit !== null && item.bought >= item.perPersonLimit) {
    return { kind: "limit" };
  }
  if (balance === null) return { kind: "unknown" };
  if (balance < item.priceCoins) return { kind: "short", need: item.priceCoins - balance };
  return { kind: "ok" };
}

export function Rewards({
  balance,
  canBuy,
  onTopUp,
}: {
  /** The season balance in coins; null when signed out or not enrolled. */
  balance: number | null;
  /** Signed in and enrolled: the only state that can buy. */
  canBuy: boolean;
  onTopUp: () => void;
}) {
  const items = useShopItems();
  const [onlyAffordable, setOnlyAffordable] = useState(false);
  const [open, setOpen] = useState<ShopItemView | null>(null);

  const all = items.data ?? [];
  const shown = onlyAffordable
    ? all.filter((i) => standingFor(i, balance).kind === "ok")
    : all;

  if (items.isLoading) return <Loading label="STOCKING THE SHELVES" />;

  if (items.isError) {
    return <ErrorNote>The shop could not be reached. Try again in a moment.</ErrorNote>;
  }

  if (all.length === 0) {
    return (
      <Empty icon="gift" title="Shelves restock during the season">
        Items go on sale here while a season runs. Hold on to your coins, they
        are worth more when there is something to spend them on.
      </Empty>
    );
  }

  return (
    <section className="flex flex-col gap-5">
      {balance !== null ? (
        <div className="flex items-center justify-between gap-4">
          <span className="font-body text-[14px] tabular-nums text-ink-muted">
            {shown.length} of {all.length}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={onlyAffordable}
            onClick={() => setOnlyAffordable((v) => !v)}
            className="inline-flex min-h-11 items-center gap-3 font-body text-[16px] text-ink"
          >
            <span
              aria-hidden
              className={cn(
                "relative h-5 w-9 border-2 transition-colors",
                onlyAffordable ? "border-pink bg-pink" : "border-surface-3 bg-surface-2",
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 size-3 bg-ink transition-[left] duration-150",
                  onlyAffordable ? "left-[18px]" : "left-0.5",
                )}
              />
            </span>
            What I can afford
          </button>
        </div>
      ) : null}

      {shown.length === 0 ? (
        <Empty icon="opal" title="Nothing in reach yet">
          Every item costs more than you hold.{" "}
          <button type="button" onClick={onTopUp} className="text-opal underline underline-offset-4">
            Buy an opal pack
          </button>{" "}
          or earn more coins by playing.
        </Empty>
      ) : (
        <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3">
          {shown.map((item) => (
            <li key={item.id}>
              <RewardCard
                item={item}
                standing={standingFor(item, balance)}
                onOpen={() => setOpen(item)}
              />
            </li>
          ))}
        </ul>
      )}

      <RewardSheet
        item={open ? (all.find((i) => i.id === open.id) ?? open) : null}
        balance={balance}
        canBuy={canBuy}
        onClose={() => setOpen(null)}
        onTopUp={() => {
          setOpen(null);
          onTopUp();
        }}
      />
    </section>
  );
}

/* ================================================================= card */

function standingWord(standing: Standing): { text: string; cls: string } | null {
  switch (standing.kind) {
    case "ok":
      return { text: "You can afford it", cls: "text-good" };
    case "short":
      return { text: `${formatNumber(standing.need)} coins short`, cls: "text-caution" };
    case "limit":
      return { text: "You have your limit", cls: "text-ink-muted" };
    case "sold-out":
      return { text: "Sold out", cls: "text-ink-muted" };
    default:
      return null;
  }
}

function RewardCard({
  item,
  standing,
  onOpen,
}: {
  item: ShopItemView;
  standing: Standing;
  onOpen: () => void;
}) {
  const gone = standing.kind === "sold-out" || standing.kind === "limit";
  const word = standingWord(standing);

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${item.name}, ${formatNumber(item.priceCoins)} coins`}
      className="group block w-full border-2 border-surface-3 bg-surface-2 text-left frame-step transition-colors duration-150 hover:border-pink active:bg-surface-3"
    >
      <span className="relative block aspect-square overflow-hidden bg-surface-3">
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.imageUrl}
            alt=""
            loading="lazy"
            className={cn("size-full object-cover", gone && "opacity-40 grayscale")}
          />
        ) : (
          <span className="flex size-full items-center justify-center">
            <Icon name="gift" size="xl" dim={gone} />
          </span>
        )}
        <span className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {item.stock !== null && !item.soldOut && item.stock <= 5 ? (
            <Flag tone="caution">{item.stock} left</Flag>
          ) : null}
          {item.bought > 0 ? <Flag tone="good">You own {item.bought}</Flag> : null}
        </span>
      </span>

      <span className="flex flex-col gap-2 p-3">
        <span
          className={cn(
            "line-clamp-2 font-body text-[16px] leading-[20px]",
            gone ? "text-ink-muted" : "text-ink",
          )}
        >
          {item.name}
        </span>
        <CoinPrice amount={item.priceCoins} dim={gone} />
        {word ? <span className={cn("font-body text-[14px] leading-[18px]", word.cls)}>{word.text}</span> : null}
      </span>
    </button>
  );
}

function Flag({
  tone,
  children,
}: {
  tone: "caution" | "good";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "px-2 py-0.5 font-pixel text-[14px] uppercase leading-4 tracking-[0.04em] text-void frame-step",
        tone === "caution" && "bg-caution",
        tone === "good" && "bg-good",
      )}
    >
      {children}
    </span>
  );
}

/* ================================================================ sheet */

function RewardSheet({
  item,
  balance,
  canBuy,
  onClose,
  onTopUp,
}: {
  item: ShopItemView | null;
  balance: number | null;
  canBuy: boolean;
  onClose: () => void;
  onTopUp: () => void;
}) {
  const { isSignedIn } = useAuthState();
  const buy = useBuy();
  const [boughtId, setBoughtId] = useState<string | null>(null);

  const close = () => {
    setBoughtId(null);
    buy.reset();
    onClose();
  };

  if (!item) return <Sheet open={false} onClose={close} label="Item">{null}</Sheet>;

  const standing = standingFor(item, balance);
  const error = buy.error as ApiError | null;
  const after = balance !== null ? balance - item.priceCoins : null;

  return (
    <Sheet open onClose={close} label={item.name} busy={buy.isPending}>
      {boughtId === item.id ? (
        <Bought
          title="It's yours"
          detail={`${item.name} is in Yours, marked paid until it is handed over to you.${
            after !== null ? ` You have ${formatNumber(Math.max(0, after))} coins left.` : ""
          }`}
          onDone={close}
        />
      ) : (
        <div className="flex flex-col">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-3">
            {item.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.imageUrl} alt="" className="size-full object-cover" />
            ) : (
              <span className="flex size-full items-center justify-center">
                <Icon name="gift" size="2xl" />
              </span>
            )}
          </div>

          <div className="flex flex-col gap-5 px-5 pb-6 pt-4">
            <div className="flex flex-col gap-3">
              <h2 className="font-display text-[clamp(28px,8vw,36px)] uppercase leading-none text-ink">
                {item.name}
              </h2>
              <CoinPrice amount={item.priceCoins} size="lg" dim={standing.kind === "sold-out"} />
            </div>

            {item.description ? (
              <p className="whitespace-pre-line font-body text-[16px] leading-[24px] text-ink-muted">
                {item.description}
              </p>
            ) : null}

            <dl className="grid grid-cols-3 gap-3 border-y-2 border-surface-3 py-4">
              <Fact
                term="In stock"
                value={item.stock === null ? "Plenty" : item.soldOut ? "None" : formatNumber(item.stock)}
              />
              <Fact
                term="Per person"
                value={item.perPersonLimit === null ? "No limit" : `${item.perPersonLimit}`}
              />
              <Fact term="You own" value={formatNumber(item.bought)} />
            </dl>

            {after !== null && standing.kind === "ok" ? (
              <div className="flex items-center justify-between gap-3 font-body text-[16px] text-ink-muted">
                <span>Coins after buying</span>
                <CoinPrice amount={after} size="sm" />
              </div>
            ) : null}

            {error ? (
              <div role="alert" className="border-2 border-heart bg-heart/10 px-3 py-3 frame-step">
                <p className="font-body text-[16px] leading-[22px] text-ink">
                  {error.message || "The purchase did not go through."}
                </p>
                <p className="mt-1 font-body text-[14px] leading-[20px] text-ink-muted">
                  Your coins were not spent. Try again in a moment.
                </p>
              </div>
            ) : null}

            {!isSignedIn ? (
              <Link href="/login?next=/shop" className={ACTION_LINK}>
                Sign in to buy
              </Link>
            ) : !canBuy ? (
              <Link href="/join" className={ACTION_LINK}>
                Join the season to buy
              </Link>
            ) : standing.kind === "short" ? (
              <div className="flex flex-col gap-3">
                <p role="status" className="font-body text-[16px] leading-[22px] text-ink">
                  Not enough coins. You have {formatNumber(balance ?? 0)} and this costs{" "}
                  {formatNumber(item.priceCoins)}, so you are {formatNumber(standing.need)} short.
                </p>
                <button type="button" onClick={onTopUp} className={ACTION_LINK}>
                  Buy an opal pack
                </button>
                <Link href="/play" className={QUIET_LINK}>
                  Earn coins by playing
                </Link>
              </div>
            ) : (
              <ConfirmButton
                label={
                  standing.kind === "sold-out"
                    ? "Sold out"
                    : standing.kind === "limit"
                      ? "You have the most you can"
                      : `Buy for ${formatNumber(item.priceCoins)} coins`
                }
                confirmLabel={`Confirm: spend ${formatNumber(item.priceCoins)} coins`}
                busyLabel="Buying"
                busy={buy.isPending}
                disabled={standing.kind === "sold-out" || standing.kind === "limit"}
                onConfirm={() =>
                  buy.mutate(item.id, {
                    onSuccess: () => setBoughtId(item.id),
                  })
                }
              />
            )}

            <p className="text-center font-body text-[14px] text-ink-muted">
              Purchases are final.
            </p>
          </div>
        </div>
      )}
    </Sheet>
  );
}

function Fact({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <dt className="font-body text-[14px] text-ink-muted">{term}</dt>
      <dd className="font-display text-[22px] leading-none tabular-nums text-ink">{value}</dd>
    </div>
  );
}
