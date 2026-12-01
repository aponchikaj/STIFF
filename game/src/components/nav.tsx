"use client";

/**
 * The chrome, drawn in the pixel world. Two layouts, one set of destinations.
 *
 * From `md` (905px): one top bar. Wordmark and places on the left, the one
 * action in the middle, hearts / Nerve / Opals and *you* on the right.
 *
 * Below `md`: a status strip on top (wordmark, identity chip, HUD) and a tab
 * bar at the bottom: City, Feed, [raised action], Board, Shop. "Me" has no
 * tab; the identity chip is the way to /me.
 *
 * The action is role-aware: PLAY for a player, VOTE for a watcher.
 *
 * Everything is a solid night panel with a 2px pixel border (pink for the
 * current place) and stepped corners. `.frame-step` is a clip-path, so the
 * border loses its corner pixels, which is the stepped look; glows would be
 * clipped, so there are none.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { Icon } from "./icon";
import { Sprite } from "./sprite";
import type { EnrolmentView } from "@/lib/api";
import type { IconName } from "@/lib/icons";
import { useAuthState, useDashboard } from "@/lib/queries";
import { cn, formatCompact } from "@/lib/utils";

/* ------------------------------------------------------------- places */

interface Place {
  href: string;
  label: string;
  icon: IconName;
}

const CITY: Place = { href: "/city", label: "City", icon: "home" };

/** Where you can go. The order is the order on screen, everywhere. */
const PLACES: Place[] = [
  { href: "/feed", label: "Feed", icon: "live" },
  { href: "/board", label: "Board", icon: "trophy" },
  { href: "/shop", label: "Shop", icon: "cart" },
];

interface Action {
  href: string;
  label: string;
  icon: IconName;
}

/** What you do here. A watcher votes; everyone else is pointed at play. */
function actionFor(enrolment: EnrolmentView | null | undefined): Action {
  return enrolment?.role === "watcher"
    ? { href: "/vote", label: "Vote", icon: "eye" }
    : { href: "/play", label: "Play", icon: "game" };
}

function isActive(pathname: string, href: string): boolean {
  // Prefix match so /feed/<id> keeps Feed lit, but "/" never matches all.
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Exact below ten thousand ("3,820" can be budgeted against), compact above. */
function formatHud(value: number): string {
  return Math.abs(value) < 10_000
    ? new Intl.NumberFormat("en-US").format(value)
    : formatCompact(value);
}

const ROLE_WORD = { player: "Player", watcher: "Watcher" } as const;

/** Shared focus ring of a pixel control. */
const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-void";

/* ---------------------------------------------------------- the trigger */

/**
 * Whether a phone has scrolled far enough to tuck the identity row away.
 *
 * An external store rather than state set from an effect, so the value is
 * read during render and the server render (never scrolled) agrees with
 * the first client render. Hysteresis — collapse past 64px, expand only
 * back above 8px — because the strip is sticky and in flow: collapsing it
 * shortens the page, and on a page that barely scrolls one threshold would
 * have the browser clamp the scroll back under it and flap forever.
 */
let identityTucked = false;

function subscribeTucked(onChange: () => void): () => void {
  const update = () => {
    const y = window.scrollY;
    const next = identityTucked ? y > 8 : y > 64;
    if (next !== identityTucked) {
      identityTucked = next;
      onChange();
    }
  };
  update();
  window.addEventListener("scroll", update, { passive: true });
  return () => window.removeEventListener("scroll", update);
}

function useIdentityTucked(): boolean {
  return useSyncExternalStore(
    subscribeTucked,
    () => identityTucked,
    () => false,
  );
}

/* ================================================================ top */

/** The top of every in-game screen: the full bar from `md`, the strip below. */
export function StatusStrip() {
  const { data } = useDashboard();
  const { isSignedIn, isResolved } = useAuthState();
  const enrolment = data?.enrolment ?? null;

  return (
    // `data-chrome` lets a full-screen view (the feed) measure the bars it
    // sits under, rather than hard-coding a height that differs by breakpoint.
    <header
      data-chrome="top"
      className="sticky top-0 z-40 border-b-2 border-surface-3 bg-surface pt-[env(safe-area-inset-top)]"
    >
      <DesktopBar
        enrolment={enrolment}
        rank={data?.rank ?? null}
        isSignedIn={isSignedIn}
        isResolved={isResolved}
      />
      <MobileStrip
        enrolment={enrolment}
        rank={data?.rank ?? null}
        isSignedIn={isSignedIn}
        isResolved={isResolved}
      />
    </header>
  );
}

interface BarProps {
  enrolment: EnrolmentView | null;
  rank: number | null;
  isSignedIn: boolean;
  isResolved: boolean;
}

/** The small chrome wordmark, linking home. 44px tall hit area. */
function Wordmark() {
  return (
    <Link
      href="/city"
      aria-label="STIFF, back to the city"
      className={cn("flex min-h-11 shrink-0 items-center", FOCUS)}
    >
      <Sprite name="type_wordmark_small" scale={2} />
    </Link>
  );
}

/** Hearts from sprites: full for the ones left, empty for the spent. */
export function SpriteHearts({
  remaining,
  total,
  scale = 2,
}: {
  remaining: number;
  total: number;
  scale?: number;
}) {
  const t = Math.max(0, total);
  const r = Math.min(Math.max(0, remaining), t);
  return (
    <span role="img" aria-label={`${r} of ${t} hearts`} className="flex items-center gap-1">
      {Array.from({ length: t }, (_, i) => (
        <Sprite key={i} name={i < r ? "heart_full" : "heart_empty"} scale={scale} />
      ))}
    </span>
  );
}

/* --------------------------------------------------------- desktop bar */

/**
 * A true three-column grid (`1fr auto 1fr`): the action sits at the centre
 * of the screen whatever the widths of the two sides.
 */
function DesktopBar({ enrolment, rank, isSignedIn, isResolved }: BarProps) {
  const pathname = usePathname();
  const action = actionFor(enrolment);

  return (
    <div className="mx-auto hidden h-[68px] w-full max-w-7xl grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 px-6 md:grid lg:gap-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3 lg:gap-5">
        <Wordmark />
        <nav aria-label="Main" className="flex min-w-0 items-center gap-1">
          {[CITY, ...PLACES].map((place) => {
            const active = isActive(pathname, place.href);
            return (
              <Link
                key={place.href}
                href={place.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "frame-step flex h-11 items-center border-2 px-3 font-pixel text-[17px] uppercase leading-none tracking-[0.04em] transition-colors duration-150 ease-out",
                  FOCUS,
                  active
                    ? "border-pink bg-pink-dark text-ink"
                    : "border-transparent text-ink-muted hover:border-surface-3 hover:bg-surface-2 hover:text-ink",
                )}
              >
                {place.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <ActionButton action={action} active={isActive(pathname, action.href)} />

      <div className="flex min-w-0 items-center justify-end gap-3 lg:gap-4">
        {enrolment ? (
          <>
            <HudPanel enrolment={enrolment} />
            <IdentityChip enrolment={enrolment} rank={rank} />
          </>
        ) : isResolved ? (
          <SignedOutActions isSignedIn={isSignedIn} />
        ) : null}
      </div>
    </div>
  );
}

/** The action on the desktop bar: the one pink-filled control. */
function ActionButton({ action, active }: { action: Action; active: boolean }) {
  return (
    <Link
      href={action.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "frame-step flex h-11 items-center gap-2.5 border-2 px-5 font-pixel text-[18px] uppercase leading-none tracking-[0.04em] text-void transition-colors duration-150 ease-out",
        FOCUS,
        active ? "border-ink bg-pink-soft" : "border-pink-pale bg-pink hover:bg-pink-soft",
      )}
    >
      <Icon name={action.icon} size="xs" />
      {action.label}
    </Link>
  );
}

/** Hearts, Nerve and Opals on one panel, for the desktop bar. */
function HudPanel({ enrolment }: { enrolment: EnrolmentView }) {
  const isPlayer = enrolment.role === "player";
  return (
    <div className="frame-step flex h-11 shrink-0 items-center gap-4 border-2 border-surface-3 bg-surface-2 px-3">
      {isPlayer ? (
        <SpriteHearts remaining={enrolment.heartsRemaining} total={enrolment.heartsTotal} />
      ) : null}
      <HudNumber href="/board" sprite="icon_nerve" label="Nerve" value={enrolment.nerve} />
      <HudNumber href="/shop#opals" sprite="icon_opal" label="Opals" value={enrolment.coins} tone="opal" />
    </div>
  );
}

function HudNumber({
  href,
  sprite,
  label,
  value,
  tone,
}: {
  href: string;
  sprite: "icon_nerve" | "icon_opal";
  label: string;
  value: number;
  tone?: "opal";
}) {
  return (
    <Link
      href={href}
      aria-label={`${label}: ${formatHud(value)}`}
      className={cn("flex min-h-11 items-center gap-1.5 hover:text-pink-soft", FOCUS)}
    >
      <Sprite name={sprite} scale={1} />
      <span
        className={cn(
          "font-pixel text-[18px] leading-none tabular-nums",
          tone === "opal" ? "text-opal" : "text-ink",
        )}
      >
        {formatHud(value)}
      </span>
    </Link>
  );
}

/* ---------------------------------------------------------- identity */

/**
 * Who you are: handle, role and rank, as one chip that is the way to /me.
 * The handle truncates (`title` and /me carry the rest).
 */
function IdentityChip({
  enrolment,
  rank,
  wide = false,
}: {
  enrolment: EnrolmentView;
  rank: number | null;
  wide?: boolean;
}) {
  const isCheater = enrolment.status === "cheater";
  return (
    <Link
      href="/me"
      title={enrolment.handle}
      aria-label={`Your profile, ${enrolment.handle}`}
      className={cn(
        "frame-step flex min-h-11 min-w-0 items-center gap-2 border-2 bg-surface-2 px-3 transition-colors duration-150 ease-out hover:border-pink",
        isCheater ? "border-danger" : "border-surface-3",
        wide ? "max-w-[60%]" : "max-w-[16rem]",
        FOCUS,
      )}
    >
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-pixel text-[17px] uppercase leading-[18px] tracking-[0.04em] text-ink">
          {enrolment.handle}
        </span>
        <span className="flex items-center gap-2 font-pixel text-[14px] uppercase leading-[16px] tracking-[0.04em]">
          {isCheater ? (
            <span className="text-danger">Cheater</span>
          ) : (
            <span className="text-ink-muted">{ROLE_WORD[enrolment.role]}</span>
          )}
          {rank !== null ? <span className="text-ink-muted tabular-nums">#{rank}</span> : null}
        </span>
      </span>
    </Link>
  );
}

/** The right-hand side when there is no enrolment to show. */
function SignedOutActions({ isSignedIn }: { isSignedIn: boolean }) {
  const quiet = cn(
    "flex min-h-11 items-center px-2 font-pixel text-[16px] uppercase tracking-[0.04em] text-ink-muted transition-colors hover:text-ink",
    FOCUS,
  );
  const loud = cn(
    "frame-step flex min-h-11 items-center border-2 border-pink-pale bg-pink px-4 font-pixel text-[16px] uppercase tracking-[0.04em] text-void transition-colors hover:bg-pink-soft",
    FOCUS,
  );
  return isSignedIn ? (
    <div className="flex items-center gap-2">
      <Link href="/me" className={quiet}>Account</Link>
      <Link href="/join" className={loud}>Join season</Link>
    </div>
  ) : (
    <div className="flex items-center gap-2">
      <Link href="/login" className={quiet}>Sign in</Link>
      <Link href="/join" className={loud}>Join</Link>
    </div>
  );
}

/* ---------------------------------------------------------- mobile top */

/**
 * The status strip, below `md`: wordmark and identity chip, then the HUD.
 *
 * Once the page scrolls the top row tucks away, leaving only the numbers.
 * With no enrolment the strip is the wordmark and the way in: the tab bar has
 * no "Me" tab, and this must never leave someone with no route to sign in.
 */
function MobileStrip({ enrolment, rank, isSignedIn, isResolved }: BarProps) {
  const tucked = useIdentityTucked();

  if (!enrolment) {
    return (
      <div className="flex min-h-14 items-center justify-between gap-2 px-3 md:hidden">
        <Wordmark />
        {isResolved ? <SignedOutActions isSignedIn={isSignedIn} /> : null}
      </div>
    );
  }

  const isPlayer = enrolment.role === "player";

  return (
    <div className="flex flex-col px-3 py-1 md:hidden">
      {/* `grid-rows` 1fr to 0fr is the one height transition that needs no
          measured height. */}
      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none",
          tucked ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
        )}
        aria-hidden={tucked || undefined}
        inert={tucked || undefined}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="flex items-center justify-between gap-2 pb-1">
            <Wordmark />
            <IdentityChip enrolment={enrolment} rank={rank} wide />
          </div>
        </div>
      </div>

      <div className="flex w-full items-center justify-between gap-2 pb-1">
        {isPlayer ? (
          <span className="flex min-h-11 items-center">
            <SpriteHearts remaining={enrolment.heartsRemaining} total={enrolment.heartsTotal} />
          </span>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-3">
          <HudNumber href="/board" sprite="icon_nerve" label="Nerve" value={enrolment.nerve} />
          <HudNumber href="/shop#opals" sprite="icon_opal" label="Opals" value={enrolment.coins} tone="opal" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================== bottom */

/**
 * The phone tab bar: City, Feed, [action], Board, Shop.
 *
 * Not fixed itself: the (app) layout puts it in a sticky dock with the
 * live-dare bar. Hidden from `md`, where the top bar carries everything.
 */
export function TabBar() {
  const pathname = usePathname();
  const { data } = useDashboard();
  const action = actionFor(data?.enrolment);
  const left = [CITY, PLACES[0]];
  const right = PLACES.slice(1);

  return (
    <nav
      aria-label="Main"
      className="border-t-2 border-surface-3 bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="mx-auto grid w-full max-w-lg grid-cols-5 items-end px-1">
        {left.map((place) => (
          <PlaceTab key={place.href} place={place} active={isActive(pathname, place.href)} />
        ))}
        <ActionTab action={action} active={isActive(pathname, action.href)} />
        {right.map((place) => (
          <PlaceTab key={place.href} place={place} active={isActive(pathname, place.href)} />
        ))}
      </div>
    </nav>
  );
}

function PlaceTab({ place, active }: { place: Place; active: boolean }) {
  return (
    <Link
      href={place.href}
      aria-current={active ? "page" : undefined}
      className={cn("group flex min-h-14 min-w-11 flex-col items-center justify-center gap-1 py-1", FOCUS)}
    >
      <span
        className={cn(
          "frame-step flex h-8 w-11 items-center justify-center border-2 transition-colors duration-150 ease-out",
          active ? "border-pink bg-pink-dark" : "border-surface-3 bg-surface-2",
        )}
      >
        <Icon name={place.icon} size="xs" dim={!active} />
      </span>
      <span
        className={cn(
          "font-pixel text-[15px] uppercase leading-none tracking-[0.04em]",
          active ? "text-pink-soft" : "text-ink-muted",
        )}
      >
        {place.label}
      </span>
    </Link>
  );
}

/**
 * The raised action. `-mt-5` lifts the plate out of the bar; the label stays
 * on the baseline with the others so the row of words reads as one line.
 */
function ActionTab({ action, active }: { action: Action; active: boolean }) {
  return (
    <Link
      href={action.href}
      aria-current={active ? "page" : undefined}
      className={cn("group flex min-h-14 flex-col items-center justify-end gap-1 py-1", FOCUS)}
    >
      <span
        className={cn(
          "frame-step -mt-5 flex size-14 items-center justify-center border-2 transition-transform duration-150 ease-out group-active:translate-y-0.5",
          active ? "border-ink bg-pink-soft" : "border-pink-pale bg-pink",
        )}
      >
        <Icon name={action.icon} size="sm" />
      </span>
      <span className="font-pixel text-[15px] uppercase leading-none tracking-[0.04em] text-pink-soft">
        {action.label}
      </span>
    </Link>
  );
}

/* --------------------------------------------------------------- back */

/** A back affordance for a detail screen. Marker, label, nothing else. */
export function BackLink({
  href,
  children = "Back",
}: {
  href: string;
  children?: string;
}) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2 py-3 min-h-11 font-pixel text-[15px] uppercase tracking-[0.04em] text-ink-muted transition-colors hover:text-pink-soft"
    >
      <Icon
        name="arrow-left"
        size="xs"
        className="opacity-60 transition-opacity group-hover:opacity-100"
      />
      {children}
    </Link>
  );
}
