"use client";

import Link from "next/link";
import { Account } from "@/components/me/account";
import { HandIns, Inbox, Shortcuts } from "@/components/me/activity";
import { AroundYou, PlayerCard } from "@/components/me/header";
import { ACTION_LINK, QUIET_LINK } from "@/components/shop/parts";
import { Sprite } from "@/components/sprite";
import { ErrorNote, Loading, Screen } from "@/components/ui";
import {
  useAuthState,
  useDashboard,
  useMyOpalOrders,
  useStanding,
} from "@/lib/queries";

/**
 * `/me`: your player card, your season, and your account.
 *
 * Read top to bottom in the order the questions come:
 *
 *   who am I here          the card: side, Nerve, coins, opals, hearts,
 *                          and the one thing to do next
 *   where do I stand       the board rows either side of you
 *   where do I go          four shortcuts
 *   what happened          the inbox
 *   what did I hand in     every upload, and where it is now
 *   the account            sign-in name, email, password, sign out
 *
 * The account (permanent, shared with the shop) and the enrolment (this
 * season's, demotable) stay visibly separate: a cheating verdict must not
 * read as though it deleted someone's account.
 */
export default function MePage() {
  const { isSignedIn, isResolved } = useAuthState();
  const dashboard = useDashboard();
  const standing = useStanding();
  const orders = useMyOpalOrders(isSignedIn);

  if (!isResolved || (isSignedIn && dashboard.isLoading)) {
    return (
      <Screen width="md" className="flex min-h-[60dvh] items-center justify-center">
        <Loading label="LOADING YOU" />
      </Screen>
    );
  }

  if (!isSignedIn) return <SignedOut />;

  const data = dashboard.data;
  if (!data) {
    return (
      <Screen width="md" className="flex flex-col items-start gap-4 py-10">
        <ErrorNote>Your profile could not be loaded. Check your connection and retry.</ErrorNote>
        <button type="button" onClick={() => void dashboard.refetch()} className={QUIET_LINK}>
          Retry
        </button>
      </Screen>
    );
  }

  const enrolment = data.enrolment;
  const playing = enrolment?.role === "player" && enrolment.status === "active";
  const opalsBought = orders.data
    ? orders.data
        .filter((o) => o.status === "paid" && !o.testMode)
        .reduce((sum, o) => sum + o.opals, 0)
    : null;

  return (
    <main className="pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <Screen width="md" className="flex flex-col gap-4 pt-2 sm:gap-5">
        <PlayerCard data={data} standing={standing.data} opalsBought={opalsBought} />
        <AroundYou standing={standing.data} />
        <Shortcuts handle={enrolment?.handle ?? null} coins={enrolment?.coins ?? null} />
        <Inbox />
        <HandIns playing={playing} />
        <Account user={data.user} handle={enrolment?.handle ?? null} />
      </Screen>
    </main>
  );
}

/** Signed out: what an account holds, and the two ways in. */
function SignedOut() {
  return (
    <main>
      <Screen width="sm" className="flex min-h-[72dvh] flex-col items-center justify-center gap-6 text-center">
        <Sprite name="char_watcher_idle" scale={4} />
        <div className="flex flex-col gap-3">
          <h1 className="font-display text-[40px] uppercase leading-none text-ink">
            You are not signed in
          </h1>
          <p className="mx-auto max-w-xs font-body text-[16px] leading-[22px] text-ink-muted">
            Your coins, your hearts, your hand-ins and your place on the board
            all live on an account.
          </p>
        </div>

        <div className="flex w-full max-w-xs flex-col gap-3">
          <Link href="/login?next=/me" className={ACTION_LINK}>
            Sign in
          </Link>
          <Link href="/join" className={QUIET_LINK}>
            Make an account
          </Link>
        </div>
      </Screen>
    </main>
  );
}
