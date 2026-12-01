"use client";

/**
 * Yours: what you bought with coins, and the opals you bought with lari.
 *
 * Two plain ledgers, newest first. Each row says what, how much, when, and
 * ends in a status word. Status is never colour alone.
 */

import Link from "next/link";
import { Empty, Loading } from "@/components/ui";
import type { OpalOrderStatus, PurchaseStatus } from "@/lib/api";
import { useMyOpalOrders, useMyPurchases } from "@/lib/queries";
import { cn, formatNumber } from "@/lib/utils";
import { ago, CoinPrice, formatGel } from "./parts";

type Tone = "good" | "caution" | "heart" | "faint";

const PURCHASE: Record<PurchaseStatus, { word: string; tone: Tone }> = {
  paid: { word: "Paid, on its way", tone: "caution" },
  fulfilled: { word: "Handed over", tone: "good" },
  cancelled: { word: "Cancelled, coins returned", tone: "faint" },
};

const ORDER: Record<OpalOrderStatus, { word: string; tone: Tone }> = {
  pending: { word: "Waiting on the bank", tone: "caution" },
  paid: { word: "Added to your balance", tone: "good" },
  failed: { word: "Failed, no opals added", tone: "heart" },
};

export function History({ signedIn }: { signedIn: boolean }) {
  const purchases = useMyPurchases();
  const orders = useMyOpalOrders(signedIn);

  if (!signedIn) {
    return (
      <Empty icon="profile" title="Sign in to see yours">
        <Link href="/login?next=/shop%23yours" className="text-opal underline underline-offset-4">
          Sign in
        </Link>{" "}
        and everything you buy shows up here.
      </Empty>
    );
  }

  if (purchases.isLoading || orders.isLoading) return <Loading label="READING YOUR RECEIPTS" />;

  const bought = purchases.data ?? [];
  const topUps = orders.data ?? [];

  if (bought.length === 0 && topUps.length === 0) {
    return (
      <Empty icon="cart" title="Nothing yet">
        Items you buy with coins and opal packs you pay for show up here.
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      {bought.length > 0 ? (
        <section aria-labelledby="hist-items" className="flex flex-col gap-3">
          <h2 id="hist-items" className="font-display text-[28px] uppercase leading-none text-ink">
            Coin shop
          </h2>
          <ul className="flex flex-col divide-y-2 divide-surface-2">
            {bought.map((p) => (
              <li key={p.id} className="flex flex-col gap-2 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={cn(
                      "min-w-0 font-body text-[16px] leading-[22px]",
                      p.status === "cancelled" ? "text-ink-faint line-through" : "text-ink",
                    )}
                  >
                    {p.itemName}
                  </span>
                  <CoinPrice amount={p.priceCoins} size="sm" dim={p.status === "cancelled"} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <Status tone={PURCHASE[p.status].tone}>{PURCHASE[p.status].word}</Status>
                  <span className="font-body text-[14px] text-ink-faint">{ago(p.createdAt)}</span>
                </div>
                {p.note ? (
                  <span className="font-body text-[14px] leading-[20px] text-ink-muted">{p.note}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {topUps.length > 0 ? (
        <section aria-labelledby="hist-opals" className="flex flex-col gap-3">
          <h2 id="hist-opals" className="font-display text-[28px] uppercase leading-none text-ink">
            Opal packs
          </h2>
          <ul className="flex flex-col divide-y-2 divide-surface-2">
            {topUps.map((o) => (
              <li key={o.id} className="flex flex-col gap-2 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-body text-[16px] leading-[22px] text-ink">
                    {o.packName}: {formatNumber(o.opals)} opals
                  </span>
                  <span className="shrink-0 font-body text-[16px] tabular-nums text-ink">
                    {formatGel(o.priceCents)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <Status tone={ORDER[o.status].tone}>{ORDER[o.status].word}</Status>
                  <span className="font-body text-[14px] text-ink-faint">
                    {ago(o.createdAt)}{o.testMode ? ", test order" : ""}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function Status({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "px-2 py-1 font-pixel text-[15px] uppercase leading-4 tracking-[0.04em] frame-step",
        tone === "good" && "bg-good/15 text-good",
        tone === "caution" && "bg-caution/15 text-caution",
        tone === "heart" && "bg-heart/15 text-heart",
        tone === "faint" && "bg-surface-3 text-ink-muted",
      )}
    >
      {children}
    </span>
  );
}
