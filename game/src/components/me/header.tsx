"use client";

/**
 * The top of /me: the player card.
 *
 * Two identities, kept visibly apart because they are different things:
 * the **account** (your sign-in, permanent, the shop's too) and the
 * **enrolment** (this season's handle and side, which can be demoted or
 * marked a cheater). The card is the enrolment; the account lives in its
 * own section below, so a cheating verdict never reads as though it deleted
 * someone's account.
 */

import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icon";
import { Sprite } from "@/components/sprite";
import type { Dashboard, Standing } from "@/lib/api";
import { useResendVerification } from "@/lib/queries";
import { cn, formatNumber } from "@/lib/utils";
import { DEMOTION_YOU, TradingCard } from "./trading-card";

/** Pixel panel for the sections under the card. */
export function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("border-2 border-surface-3 bg-surface-2 frame-step", className)}>
      {children}
    </section>
  );
}

const CTA =
  "flex min-h-12 items-center justify-center bg-pink px-5 py-3 text-center font-pixel text-[20px] uppercase leading-5 tracking-[0.04em] text-void frame-step transition-colors duration-150 hover:bg-pink-soft active:bg-pink-deep";

/* ============================================================== the card */

export function PlayerCard({
  data,
  standing,
  opalsBought,
}: {
  data: Dashboard;
  standing: Standing | undefined;
  /** Total of paid opal orders; null while unknown. */
  opalsBought: number | null;
}) {
  const { user, enrolment, today } = data;
  const handle = enrolment?.handle ?? user.username;
  const player = enrolment?.role === "player" && enrolment.status === "active";
  const fell = enrolment !== null && enrolment.status !== "active";

  const reason = !fell
    ? null
    : enrolment.demotionReason
      ? DEMOTION_YOU[enrolment.demotionReason]
      : "Your season as a player is over.";

  return (
    <TradingCard
      handle={handle}
      role={enrolment?.role ?? null}
      status={enrolment?.status ?? null}
      nerve={enrolment?.nerve ?? null}
      coins={enrolment ? enrolment.coins : undefined}
      opals={enrolment ? opalsBought : undefined}
      hearts={player ? { remaining: enrolment.heartsRemaining, total: enrolment.heartsTotal } : null}
      rank={enrolment ? (standing?.onBoard ? standing.rank : null) : undefined}
      rankTotal={standing?.onBoard ? standing.total : null}
      reason={reason}
      subtitle={
        <>
          {data.season ? <span>{data.season.title}</span> : null}
          <span>Playing since {new Date(user.createdAt).getFullYear()}</span>
          {enrolment ? (
            <Link
              href={`/u/${encodeURIComponent(enrolment.handle)}`}
              className="inline-flex min-h-11 items-center text-opal underline underline-offset-4"
            >
              See your public card
            </Link>
          ) : null}
        </>
      }
    >
      <EmailLine email={user.email} verified={user.isVerified} />

      {!enrolment ? (
        <>
          <p className="font-body text-[16px] leading-[22px] text-ink-muted">
            Player or watcher, one per season.
            {data.rememberedRole ? ` We kept your choice of ${data.rememberedRole}.` : ""}
          </p>
          <Link href="/join" className={CTA}>
            Pick a side
          </Link>
        </>
      ) : (
        <>
          {player && today ? <TodayBar done={today.handedIn} needed={today.minimum} /> : null}
          {player ? (
            <Link href="/play" className={CTA}>
              Play today&apos;s opal
            </Link>
          ) : enrolment.status !== "cheater" ? (
            <Link href="/vote" className={CTA}>
              Vote and earn coins
            </Link>
          ) : null}
        </>
      )}
    </TradingCard>
  );
}

/** The address, and a nudge: the only way back into a lost account. */
function EmailLine({ email, verified }: { email: string | null; verified: boolean }) {
  const resend = useResendVerification();

  if (!email) {
    return (
      <p className="flex items-start gap-2 font-body text-[14px] leading-[20px] text-caution">
        <Icon name="warning" size="xs" className="mt-0.5 shrink-0" />
        No email. Add one under Account, or a lost password is a lost account.
      </p>
    );
  }

  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-[14px] leading-[20px] text-ink-muted">
      <span className="break-all">{email}</span>
      {verified ? (
        <span className="text-good">Verified</span>
      ) : resend.isSuccess ? (
        <span className="text-good">Link sent. Check your inbox.</span>
      ) : (
        <button
          type="button"
          onClick={() => resend.mutate()}
          disabled={resend.isPending}
          className="min-h-11 text-caution underline underline-offset-4 disabled:opacity-50"
        >
          {resend.isPending ? "Sending" : "Not verified. Send the link."}
        </button>
      )}
    </p>
  );
}

/** Today's hand-ins against the nightly minimum: the number that ends seasons. */
function TodayBar({ done, needed }: { done: number; needed: number }) {
  const met = done >= needed;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <span className="font-label text-[14px] text-ink-muted">Today</span>
        <span className={cn("font-body text-[14px] tabular-nums", met ? "text-good" : "text-caution")}>
          {met ? "Minimum met" : `${done} of ${needed} handed in`}
        </span>
      </div>
      <div className="flex gap-1.5" role="img" aria-label={`${done} of ${needed} handed in today`}>
        {Array.from({ length: Math.max(needed, 1) }, (_, i) => (
          <span key={i} className={cn("h-3 flex-1", i < done ? "bg-good" : "bg-surface-3")} />
        ))}
      </div>
    </div>
  );
}

/* ============================================================ around you */

/** The board rows either side of you, this one included. */
export function AroundYou({ standing }: { standing: Standing | undefined }) {
  if (!standing?.onBoard || standing.around.length === 0) return null;

  return (
    <Card>
      <div className="flex flex-col gap-1 p-3">
        <div className="flex items-center justify-between gap-3 pb-1">
          <h2 className="font-display text-[28px] uppercase leading-none text-ink">Around you</h2>
          <Link
            href="/board"
            className="inline-flex min-h-11 items-center font-body text-[14px] text-opal underline underline-offset-4"
          >
            Full board
          </Link>
        </div>
        <ol className="flex flex-col gap-1">
          {standing.around.map((row) => {
            const me = row.handle === standing.handle;
            return (
              <li
                key={row.handle}
                className={cn(
                  "flex min-h-11 items-center gap-3 px-3 py-1.5",
                  me ? "border-2 border-pink bg-surface-3" : "bg-surface",
                )}
              >
                <span className="w-10 font-display text-[22px] leading-none tabular-nums text-ink-muted">
                  {formatNumber(row.rank)}
                </span>
                <span className="min-w-0 flex-1 truncate font-pixel text-[18px] uppercase leading-5 text-ink">
                  {row.handle}
                  {me ? <span className="sr-only"> (you)</span> : null}
                </span>
                <Sprite name="icon_nerve" scale={1} />
                <span className="font-display text-[24px] leading-none tabular-nums text-ink">
                  {formatNumber(row.nerve)}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </Card>
  );
}
