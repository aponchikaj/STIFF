"use client";

/**
 * Opal packs: buying coins with real lari.
 *
 * The hero says what an opal is in plain words, including what it is not:
 * it costs real money and cannot be turned back into money. Packs are cards
 * with the price in lari. Every state that cannot buy says why instead of
 * hiding the price list: signed out, not in the season, or card payment not
 * switched on yet.
 *
 * Checkout is a sheet with the method picker and a button that asks twice.
 * A bank that answers with a redirect is followed; the order is already on
 * record as pending by then.
 */

import Link from "next/link";
import { useState } from "react";
import { Sheet } from "@/components/sheet";
import { Sprite } from "@/components/sprite";
import { Empty, ErrorNote, Loading } from "@/components/ui";
import type {
  ApiError,
  OpalCheckoutResult,
  OpalMethodView,
  OpalPackView,
  OpalPaymentMethod,
} from "@/lib/api";
import { useBuyOpals, useOpals } from "@/lib/queries";
import { cn, formatNumber } from "@/lib/utils";
import {
  ACTION_LINK,
  Bought,
  ConfirmButton,
  formatGel,
  GelPrice,
  OpalAmount,
  PANEL,
} from "./parts";

export function OpalPacks({
  signedIn,
  enrolled,
}: {
  signedIn: boolean;
  enrolled: boolean;
}) {
  const opals = useOpals();
  const [open, setOpen] = useState<OpalPackView | null>(null);

  const packs = opals.data?.packs ?? [];
  const methods = opals.data?.methods ?? [];
  const live = methods.filter((m) => m.available);
  const testMode = live.some((m) => m.testMode);

  // The best opals-per-lari, marked only when there is a real choice and
  // the admin has not already badged a pack themselves.
  const bestId =
    packs.length > 1 && !packs.some((p) => p.badge)
      ? packs.reduce((best, p) =>
          p.opals / p.priceCents > best.opals / best.priceCents ? p : best,
        ).id
      : null;

  const blocker: string | null = !signedIn
    ? "signed-out"
    : !enrolled
      ? "not-enrolled"
      : live.length === 0
        ? "no-card"
        : null;

  if (opals.isLoading) return <Loading label="COUNTING OPALS" />;
  if (opals.isError) {
    return <ErrorNote>The opal store could not be reached. Try again in a moment.</ErrorNote>;
  }

  return (
    <section className="flex flex-col gap-6">
      {/* the hero: what an opal is, honestly */}
      <div className={cn(PANEL, "flex items-center gap-4 p-4")}>
        <Sprite name="opal_spin" scale={4} />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h2 className="font-display text-[32px] uppercase leading-[28px] text-opal">
            Opal packs
          </h2>
          <p className="font-body text-[16px] leading-[22px] text-ink">
            Opals cost real lari. They can&apos;t be withdrawn or turned back into money.
          </p>
        </div>
      </div>

      <p className="font-body text-[16px] leading-[22px] text-ink-muted">
        A pack adds coins to your balance, to spend in the coin shop. Bought
        opals you have not spent when the season ends carry over to the next one.
      </p>

      {testMode ? (
        <p className="border-2 border-caution bg-caution/10 px-3 py-2 font-body text-[16px] leading-[22px] text-caution frame-step">
          Test mode: no real money moves.
        </p>
      ) : null}

      {packs.length === 0 ? (
        <Empty icon="opal" title="No packs on sale">
          Opal packs go on sale here. Earn coins by playing and voting in the
          meantime.
        </Empty>
      ) : (
        <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3">
          {packs.map((pack) => (
            <li key={pack.id}>
              <PackCard
                pack={pack}
                badge={pack.badge ?? (pack.id === bestId ? "Best value" : null)}
                onOpen={() => setOpen(pack)}
              />
            </li>
          ))}
        </ul>
      )}

      {/* why it cannot be bought, said plainly */}
      {packs.length > 0 && blocker ? (
        <p className={cn(PANEL, "px-4 py-3.5 font-body text-[16px] leading-[22px] text-ink-muted")}>
          {blocker === "signed-out" ? (
            <>
              <Link href="/login?next=/shop%23opals" className="text-opal underline underline-offset-4">
                Sign in
              </Link>{" "}
              to buy opals.
            </>
          ) : blocker === "not-enrolled" ? (
            <>
              Opals land on your season balance.{" "}
              <Link href="/join" className="text-opal underline underline-offset-4">
                Join the season
              </Link>{" "}
              first.
            </>
          ) : (
            (methods[0]?.note ?? "Card payment is coming soon.")
          )}
        </p>
      ) : null}

      <PackSheet
        pack={open}
        live={live}
        blocker={blocker}
        onClose={() => setOpen(null)}
      />
    </section>
  );
}

function PackCard({
  pack,
  badge,
  onOpen,
}: {
  pack: OpalPackView;
  badge: string | null;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${pack.name}: ${formatNumber(pack.opals)} opals for ${formatGel(pack.priceCents)}`}
      className={cn(
        "group flex min-h-11 w-full flex-col gap-3 border-2 bg-surface-2 p-4 text-left frame-step transition-colors duration-150 hover:bg-surface-3 active:bg-surface-3",
        badge ? "border-opal" : "border-surface-3 hover:border-opal",
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-label text-[14px] leading-4 text-ink-muted">{pack.name}</span>
        {badge ? (
          <span className="bg-opal px-2 py-0.5 font-pixel text-[14px] uppercase leading-4 text-void frame-step">
            {badge}
          </span>
        ) : null}
      </span>
      <OpalAmount amount={pack.opals} size="lg" />
      <span className="flex items-center justify-between gap-2 bg-surface-3 px-3 py-2 text-ink frame-step group-hover:bg-surface">
        <GelPrice cents={pack.priceCents} className="text-[28px] leading-none" />
        <span className="font-pixel text-[16px] uppercase tracking-[0.04em] text-pink-soft">Buy</span>
      </span>
    </button>
  );
}

function PackSheet({
  pack,
  live,
  blocker,
  onClose,
}: {
  pack: OpalPackView | null;
  live: OpalMethodView[];
  blocker: string | null;
  onClose: () => void;
}) {
  const buy = useBuyOpals();
  const [picked, setPicked] = useState<OpalPaymentMethod | null>(null);
  const [done, setDone] = useState<OpalCheckoutResult | null>(null);

  // The reader's pick while it is still live, else the first that works.
  // Derived, not synced: a bank switching off mid-visit moves the pick.
  const method =
    picked && live.some((m) => m.method === picked) ? picked : (live[0]?.method ?? null);
  const error = buy.error as ApiError | null;

  const close = () => {
    setDone(null);
    buy.reset();
    onClose();
  };

  if (!pack) return <Sheet open={false} onClose={close} label="Opal pack">{null}</Sheet>;

  return (
    <Sheet open onClose={close} label={`Buy ${pack.name}`} busy={buy.isPending}>
      {done ? (
        <Bought
          title={`+${formatNumber(done.order.opals)} opals`}
          detail={`Added to your balance${
            done.coins !== null ? `. You have ${formatNumber(done.coins)} coins now` : ""
          }.${done.order.testMode ? " Test mode: no money moved." : ""}`}
          onDone={close}
        />
      ) : (
        <div className="flex flex-col gap-5 px-5 pb-6 pt-10">
          <div className="flex items-center gap-4">
            <Sprite name="opal_spin" scale={4} />
            <div className="flex flex-col gap-1">
              <OpalAmount amount={pack.opals} size="lg" />
              <span className="font-label text-[14px] text-ink-muted">{pack.name}</span>
            </div>
          </div>

          <div className="flex items-center justify-between border-y-2 border-surface-3 py-4">
            <span className="font-body text-[16px] text-ink-muted">You pay</span>
            <GelPrice cents={pack.priceCents} className="text-[36px] leading-none text-ink" />
          </div>

          <p className="font-body text-[14px] leading-[20px] text-ink-muted">
            This is real money. Opals can&apos;t be withdrawn or turned back into money.
          </p>

          {live.length > 1 ? (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 font-label text-[14px] text-ink-muted">Pay with</legend>
              {live.map((m) => {
                const active = m.method === method;
                return (
                  <label
                    key={m.method}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-center gap-3 border-2 px-4 py-2.5 frame-step transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2",
                      active ? "border-pink bg-surface-3" : "border-surface-3 bg-surface-2 hover:bg-surface-3",
                    )}
                  >
                    <input
                      type="radio"
                      name="opal-method"
                      value={m.method}
                      checked={active}
                      onChange={() => setPicked(m.method)}
                      className="sr-only"
                    />
                    <span aria-hidden className={cn("size-3", active ? "bg-pink" : "bg-surface-3")} />
                    <span className="font-body text-[16px] text-ink">{m.label}</span>
                  </label>
                );
              })}
            </fieldset>
          ) : live.length === 1 ? (
            <p className="font-body text-[16px] text-ink-muted">Pay with {live[0].label}</p>
          ) : null}

          {error ? (
            <div role="alert" className="border-2 border-heart bg-heart/10 px-3 py-3 frame-step">
              <p className="font-body text-[16px] leading-[22px] text-ink">
                {error.message || "The payment did not go through."}
              </p>
              <p className="mt-1 font-body text-[14px] leading-[20px] text-ink-muted">
                Check Yours in the shop before you try again, so you are not charged twice.
              </p>
            </div>
          ) : null}

          {blocker === "signed-out" ? (
            <Link href="/login?next=/shop%23opals" className={ACTION_LINK}>
              Sign in to buy
            </Link>
          ) : blocker === "not-enrolled" ? (
            <Link href="/join" className={ACTION_LINK}>
              Join the season to buy
            </Link>
          ) : (
            <ConfirmButton
              label={blocker === "no-card" ? "Card payment coming soon" : `Pay ${formatGel(pack.priceCents)}`}
              confirmLabel={`Confirm: pay ${formatGel(pack.priceCents)}`}
              busyLabel="Contacting the bank"
              busy={buy.isPending}
              disabled={blocker === "no-card" || !method}
              onConfirm={() => {
                if (!method) return;
                buy.mutate(
                  { packId: pack.id, method },
                  {
                    onSuccess: (result) => {
                      if (result.next.kind === "redirect") {
                        window.location.assign(result.next.url);
                        return;
                      }
                      setDone(result);
                    },
                  },
                );
              }}
            />
          )}
        </div>
      )}
    </Sheet>
  );
}
