"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { History } from "@/components/shop/history";
import { OpalPacks } from "@/components/shop/opal-packs";
import { ACTION_LINK, PANEL } from "@/components/shop/parts";
import { Rewards } from "@/components/shop/rewards";
import { Sprite } from "@/components/sprite";
import { Screen } from "@/components/ui";
import { useAuthState, useDashboard, useMyOpalOrders } from "@/lib/queries";
import { useChromeInsets } from "@/lib/reel-state";
import { cn, formatNumber } from "@/lib/utils";

/**
 * `/shop`: the item shop.
 *
 * The wallet first, because every decision below it is "can I afford
 * this": the exact coin balance and the opals you have bought. Then three
 * tabs, one job each:
 *
 *   Coin shop  what coins buy, and whether *you* can have it
 *   Opals      buying coin packs with real lari
 *   Yours      what you bought, and its status
 *
 * The tab lives in the URL hash (`/shop#opals`): the top bar's counter links
 * straight to the Opals tab, and a reload keeps your place. Browsing is
 * public: the shop is a reason to want an account.
 */

const TABS = [
  { id: "rewards", label: "Coin shop" },
  { id: "opals", label: "Opals" },
  { id: "yours", label: "Yours" },
] as const;

type Tab = (typeof TABS)[number]["id"];

/* -------------------------------------------------- the tab, in the hash */

/**
 * Every way the hash can change. `hashchange` alone misses one: Next.js's
 * `<Link href="/shop#opals">` updates the URL with `pushState`, which fires
 * no `hashchange`, so clicking it while already on /shop would not switch
 * tabs. A click on any in-page link is re-read once the router has moved;
 * `popstate` covers back and forward.
 */
function subscribeHash(onChange: () => void) {
  const later = () => window.setTimeout(onChange, 0);
  const onClick = (event: MouseEvent) => {
    const link = (event.target as Element | null)?.closest?.("a[href]");
    if (link?.getAttribute("href")?.includes("#")) later();
  };
  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  document.addEventListener("click", onClick);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
    document.removeEventListener("click", onClick);
  };
}

function readTab(): Tab {
  const hash = window.location.hash.replace("#", "");
  return (TABS.find((t) => t.id === hash)?.id ?? "rewards") as Tab;
}

function goTo(tab: Tab) {
  // replaceState, then a synthetic hashchange: tabs should not each leave a
  // back-button stop, but the store still has to hear about it.
  const url = new URL(window.location.href);
  url.hash = tab === "rewards" ? "" : tab;
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

export default function ShopPage() {
  const tab = useSyncExternalStore(subscribeHash, readTab, () => "rewards" as Tab);
  const { isSignedIn } = useAuthState();
  const dashboard = useDashboard();
  const orders = useMyOpalOrders(isSignedIn);
  // The tabs stick just under the app's top bar, whatever its height.
  const insets = useChromeInsets();
  const enrolment = dashboard.data?.enrolment ?? null;
  const balance = enrolment?.coins ?? null;

  // Opals you have paid for. Not the unspent amount: the API keeps one
  // balance, in coins, so this is a running total of paid orders.
  const opalsBought = (orders.data ?? [])
    .filter((o) => o.status === "paid" && !o.testMode)
    .reduce((sum, o) => sum + o.opals, 0);

  return (
    <main className="pb-[max(2rem,env(safe-area-inset-bottom))]">
      <Screen width="md" className="flex flex-col gap-6 py-4 sm:py-8">
        <Wallet
          signedIn={isSignedIn}
          enrolled={enrolment !== null}
          loading={isSignedIn && dashboard.isLoading}
          balance={balance}
          opalsBought={isSignedIn ? opalsBought : null}
          onTopUp={() => goTo("opals")}
        />

        <div
          role="tablist"
          aria-label="Shop"
          className="sticky z-20 -mx-4 grid grid-cols-3 gap-2 bg-void/95 px-4 py-2 sm:-mx-6 sm:px-6"
          style={{ top: insets.top }}
        >
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`shop-tab-${t.id}`}
                aria-selected={active}
                aria-controls={`shop-${t.id}`}
                onClick={() => goTo(t.id)}
                className={cn(
                  "min-h-11 px-2 font-pixel text-[20px] uppercase leading-5 tracking-[0.04em] frame-step transition-colors duration-150",
                  active
                    ? "bg-pink text-void"
                    : "bg-surface-2 text-ink-muted hover:bg-surface-3 hover:text-ink",
                )}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div
          key={tab}
          id={`shop-${tab}`}
          role="tabpanel"
          aria-labelledby={`shop-tab-${tab}`}
          className="min-h-[40vh]"
        >
          {tab === "rewards" ? (
            <Rewards
              balance={balance}
              canBuy={isSignedIn && enrolment !== null}
              onTopUp={() => goTo("opals")}
            />
          ) : tab === "opals" ? (
            <OpalPacks signedIn={isSignedIn} enrolled={enrolment !== null} />
          ) : (
            <History signedIn={isSignedIn} />
          )}
        </div>
      </Screen>
    </main>
  );
}

/**
 * The wallet: exact balances, large. Signed out or outside the season it
 * says what would put a balance here instead.
 */
function Wallet({
  signedIn,
  enrolled,
  loading,
  balance,
  opalsBought,
  onTopUp,
}: {
  signedIn: boolean;
  enrolled: boolean;
  loading: boolean;
  balance: number | null;
  opalsBought: number | null;
  onTopUp: () => void;
}) {
  return (
    <header className={cn(PANEL, "flex flex-col gap-4 p-4")}>
      <h1 className="font-display text-[36px] uppercase leading-none text-ink">Item shop</h1>

      {signedIn && enrolled && balance !== null ? (
        <>
          <dl className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2 bg-surface px-3 py-3 frame-step">
              <dt className="font-label text-[14px] text-ink-muted">Coins</dt>
              <dd className="flex items-center gap-2">
                <Sprite name="coin_spin" scale={2} />
                <span className="font-display text-[clamp(28px,9vw,40px)] leading-none tabular-nums text-coin">
                  {formatNumber(balance)}
                </span>
              </dd>
            </div>
            <div className="flex flex-col gap-2 bg-surface px-3 py-3 frame-step">
              <dt className="font-label text-[14px] text-ink-muted">Opals bought</dt>
              <dd className="flex items-center gap-2">
                <Sprite name="icon_opal" scale={2} />
                <span className="font-display text-[clamp(28px,9vw,40px)] leading-none tabular-nums text-opal">
                  {formatNumber(opalsBought ?? 0)}
                </span>
              </dd>
            </div>
          </dl>
          <p className="font-body text-[14px] leading-[20px] text-ink-muted">
            Bought opals are coins you paid lari for. This is the total of your paid orders,
            not what is left unspent.
          </p>
          <button type="button" onClick={onTopUp} className={ACTION_LINK}>
            Buy opals
          </button>
        </>
      ) : loading ? (
        <p className="font-pixel text-[16px] uppercase tracking-[0.04em] text-ink-muted">
          Counting your coins
          <span className="animate-[blink_0.7s_steps(2,end)_infinite]"> ▮</span>
        </p>
      ) : (
        <>
          <p className="font-body text-[16px] leading-[22px] text-ink-muted">
            {!signedIn
              ? "Sign in to see your coins and spend them."
              : "Join the season to hold coins. Players and watchers both earn them."}
          </p>
          <Link href={!signedIn ? "/login?next=/shop" : "/join"} className={ACTION_LINK}>
            {!signedIn ? "Sign in" : "Join the season"}
          </Link>
        </>
      )}
    </header>
  );
}
