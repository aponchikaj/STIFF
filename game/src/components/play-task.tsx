"use client";

/**
 * The dare an opal deals, as a small game loop.
 *
 *   nothing held  dealt the moment the opal is opened; DRAW after that
 *   offered       MISSION BRIEFING: the dare, how it is proved, what it pays,
 *                 your hearts, then ACCEPT DARE or DECLINE
 *   accepted      LIVE DARE: the bomb-timer clock and one button, CAPTURE
 *   submitted     handed in; draw the next one
 *   expired,      the heart that burned, and why
 *   declined
 *   no hearts     you are a watcher now
 *
 * The money is stated as the server settles it: the reward is paid when the
 * watchers pass the hand-in; a decline, a give-up or a clock that hits zero
 * costs one heart; only a team dare also costs coins.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CityScene } from "@/components/city-scene";
import { Clock } from "@/components/clock";
import {
  HandInSheet,
  MAX_PHOTO_BYTES,
  MAX_VIDEO_BYTES,
  MAX_VIDEO_SECONDS,
  MIN_VIDEO_SECONDS,
} from "@/components/hand-in";
import {
  ActionButton,
  HeartsRow,
  StepFrame,
} from "@/components/opal/opal-art";
import { Sprite } from "@/components/sprite";
import { Body, Dialog, Display, Loading } from "@/components/ui";
import {
  ApiError,
  errorMessages,
  type AssignmentView,
  type PlayableTask,
  type SeasonDay,
  type TemplateCriterion,
} from "@/lib/api";
import { useCountdown, usePrefersReducedMotion } from "@/lib/hooks";
import {
  useAcceptAssignment,
  useCurrentAssignment,
  useDeclineAssignment,
  useDrawTask,
} from "@/lib/queries";

const NAME: Record<SeasonDay, string> = { 1: "001", 2: "002", 3: "003" };
const TOTAL_HEARTS = 3;

/** The sticky bar that holds a screen's buttons: bottom third, safe-area aware. */
function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-[var(--tabbar-h,0px)] z-10 -mx-4 flex flex-col gap-3 bg-void/95 px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3">
      {children}
    </div>
  );
}

export function TaskArea({
  day,
  heartsRemaining,
  today,
  autoDraw,
}: {
  /** The open opal: the tier a draw deals from. */
  day: SeasonDay;
  heartsRemaining: number;
  today: { handedIn: number; minimum: number } | null;
  /** Deal at once, because the opal is open. Fires at most once. */
  autoDraw: boolean;
}) {
  const assignment = useCurrentAssignment();
  const draw = useDrawTask();
  const accept = useAcceptAssignment();
  const decline = useDeclineAssignment();

  const [handInOpen, setHandInOpen] = useState(false);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [moment, setMoment] = useState(false);
  // The server's "current" is only an offer or a running clock, so a hand-in
  // vanishes from it the moment it lands. Kept here so the screen can say
  // "handed in" instead of falling straight back to an empty draw.
  const [handedIn, setHandedIn] = useState<AssignmentView | null>(null);

  const held = assignment.data ?? null;
  const current = held ?? handedIn;
  const holding =
    current && (current.status === "offered" || current.status === "accepted");

  // One draw, guarded by a ref so a re-render (or React's development
  // double-mount) cannot deal twice. Not on an API error: that needs a retry,
  // not a second silent request.
  const dealt = useRef(false);
  useEffect(() => {
    if (!autoDraw || dealt.current || assignment.isLoading || assignment.isError || holding) return;
    dealt.current = true;
    draw.mutate(day);
  }, [autoDraw, assignment.isLoading, assignment.isError, holding, day, draw]);

  if (assignment.isLoading) return <Loading label="READING YOUR DARE" />;

  if (assignment.isError) {
    return (
      <ErrorPanel
        title="Could not load your dare"
        error={assignment.error}
        retrying={assignment.isFetching}
        onRetry={() => void assignment.refetch()}
      />
    );
  }

  const outOfHearts =
    (heartsRemaining <= 0 || decline.data?.demoted === true) &&
    current?.status !== "submitted";

  const refused =
    draw.error instanceof ApiError && (draw.error.isConflict || draw.error.isForbidden);
  const otherError = ((): unknown => {
    if (refused) return decline.error ?? accept.error ?? null;
    return draw.error ?? accept.error ?? decline.error ?? null;
  })();

  return (
    <section className="flex w-full flex-col gap-5">
      {otherError ? (
        <ErrorPanel title="That did not go through" error={otherError} />
      ) : null}

      {outOfHearts ? (
        <OutOfHearts />
      ) : draw.isPending && !holding ? (
        <Dealing day={day} />
      ) : refused ? (
        <Refused error={draw.error as ApiError} onRetry={() => draw.mutate(day)} retrying={draw.isPending} />
      ) : !current || current.status === "declined" || current.status === "expired" ? (
        <DrawStage
          day={day}
          pending={draw.isPending}
          lastStatus={current?.status}
          burned={current?.heartBurned ?? false}
          heartsRemaining={heartsRemaining}
          onDraw={() => draw.mutate(day)}
        />
      ) : current.status === "offered" ? (
        <TaskOffer
          assignment={current}
          heartsRemaining={heartsRemaining}
          accepting={accept.isPending}
          onAccept={() => accept.mutate(current.id, { onSuccess: () => setMoment(true) })}
          onDecline={() => setDeclineOpen(true)}
        />
      ) : current.status === "accepted" ? (
        <LiveDare
          assignment={current}
          onHandIn={() => setHandInOpen(true)}
          onExpire={() => void assignment.refetch()}
        />
      ) : (
        <SubmittedStage
          assignment={current}
          day={day}
          drawing={draw.isPending}
          heartsRemaining={heartsRemaining}
          onDraw={() => {
            setHandedIn(null);
            draw.mutate(day);
          }}
        />
      )}

      {today && !outOfHearts ? <DailyProgress done={today.handedIn} needed={today.minimum} /> : null}

      <Dialog
        open={declineOpen}
        title="Decline? You lose 1 heart."
        destructive
        confirmLabel="DECLINE"
        cancelLabel="KEEP IT"
        busy={decline.isPending}
        onCancel={() => setDeclineOpen(false)}
        onConfirm={() => {
          if (!current) return;
          decline.mutate(current.id, { onSettled: () => setDeclineOpen(false) });
        }}
      >
        <span className="mr-2 inline-block align-middle">
          <Sprite name="heart_break" scale={3} />
        </span>
        {heartsRemaining <= 1
          ? "This is your last heart. Declining makes you a watcher."
          : `You have ${heartsRemaining} of ${TOTAL_HEARTS} hearts. The dare does not come back.`}
      </Dialog>

      {moment ? <AcceptedMoment onDone={() => setMoment(false)} /> : null}

      {current && handInOpen ? (
        <HandInSheet
          assignment={current}
          onClose={() => setHandInOpen(false)}
          onDone={(done) => setHandedIn({ ...done, status: "submitted" })}
        />
      ) : null}
    </section>
  );
}

/* ================================================================ states */

function Dealing({ day }: { day: SeasonDay }) {
  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center">
      <Sprite name="opal_spin" scale={4} />
      <span className="font-pixel text-[18px] uppercase tracking-[0.04em] text-ink-muted">
        Opal {NAME[day]} is dealing
        <span className="animate-[blink_0.7s_steps(2,end)_infinite]"> ▮</span>
      </span>
    </div>
  );
}

/** The opal said no: locked, closed, or this player may not draw. */
function Refused({
  error,
  onRetry,
  retrying,
}: {
  error: ApiError;
  onRetry: () => void;
  retrying: boolean;
}) {
  return (
    <>
      <StepFrame tone="danger">
        <div role="alert" className="flex flex-col gap-3">
          <Display size="hero">The opal did not deal</Display>
          <Body size="md" className="text-ink">
            {error.message}
          </Body>
          <Body size="sm">
            It may be locked or closed, or the server is not letting you draw
            right now. Nothing was taken from you.
          </Body>
        </div>
      </StepFrame>
      <ActionBar>
        <ActionButton onClick={onRetry} loading={retrying} loadingLabel="DRAWING">
          TRY AGAIN
        </ActionButton>
        <ActionButton href="/play" variant="secondary">
          BACK TO THE OPALS
        </ActionButton>
      </ActionBar>
    </>
  );
}

function DrawStage({
  day,
  pending,
  lastStatus,
  burned,
  heartsRemaining,
  onDraw,
}: {
  day: SeasonDay;
  pending: boolean;
  lastStatus?: AssignmentView["status"];
  burned: boolean;
  heartsRemaining: number;
  onDraw: () => void;
}) {
  const expired = lastStatus === "expired";
  const declined = lastStatus === "declined";
  const lost = expired || declined;

  return (
    <>
      <StepFrame tone={lost ? "danger" : "dim"}>
        <div className="flex flex-col items-center gap-4 text-center">
          {lost ? <Sprite name="heart_break" scale={5} /> : <Sprite name="opal_spin" scale={4} />}
          <h2 className="m-0">
            <Display size="title">
              {expired ? "Time is up" : declined ? "You said no" : "Nothing in hand"}
            </Display>
          </h2>
          <Body size="md" className="max-w-[40ch] text-ink">
            {expired
              ? `The clock hit zero before you handed in${burned ? ", so 1 heart burned" : ""}.`
              : declined
                ? "You turned the dare down, and that cost 1 heart."
                : "The opal picks the dare. Accept it, or it costs you a heart."}
          </Body>
          <div className="flex items-center gap-3">
            <HeartsRow remaining={heartsRemaining} total={TOTAL_HEARTS} scale={2} />
            <span className="font-pixel text-[18px] uppercase tracking-[0.04em] text-ink-muted">
              {heartsRemaining === 1 ? "Last heart" : `${heartsRemaining} hearts left`}
            </span>
          </div>
        </div>
      </StepFrame>
      {heartsRemaining === 1 ? <LastHeart /> : null}
      <ActionBar>
        <ActionButton onClick={onDraw} loading={pending} loadingLabel="DRAWING">
          {`DRAW FROM ${NAME[day]}`}
        </ActionButton>
      </ActionBar>
    </>
  );
}

function OutOfHearts() {
  return (
    <>
      <StepFrame tone="danger">
        <div className="flex flex-col items-center gap-4 text-center">
          <Sprite name="heart_break" scale={5} />
          <h2 className="m-0">
            <Display size="title">You are a watcher now</Display>
          </h2>
          <Body size="md" className="max-w-[40ch] text-ink">
            Your last heart is gone, so you cannot draw dares any more. You can
            still judge other players&rsquo; proof and earn coins for correct
            votes.
          </Body>
          <HeartsRow remaining={0} total={TOTAL_HEARTS} scale={3} />
        </div>
      </StepFrame>
      <ActionBar>
        <ActionButton href="/vote">GO VOTE</ActionButton>
        <ActionButton href="/feed" variant="secondary">
          WATCH THE FEED
        </ActionButton>
      </ActionBar>
    </>
  );
}

function LastHeart() {
  return (
    <StepFrame tone="danger" innerClassName="p-3">
      <div role="status" className="flex items-center gap-3">
        <Sprite name="heart_full" scale={3} />
        <Body size="md" className="text-ink">
          Last heart. Lose it and you become a watcher.
        </Body>
      </div>
    </StepFrame>
  );
}

function SubmittedStage({
  assignment,
  day,
  drawing,
  heartsRemaining,
  onDraw,
}: {
  assignment: AssignmentView;
  day: SeasonDay;
  drawing: boolean;
  heartsRemaining: number;
  onDraw: () => void;
}) {
  const { task } = assignment;
  return (
    <>
      <StepFrame tone="pink">
        <div className="flex flex-col items-center gap-4 text-center">
          <Sprite name="fx_approve" scale={5} />
          <h2 className="m-0">
            <Display size="title">Handed in</Display>
          </h2>
          <Body size="md" className="max-w-[40ch] text-ink">
            Watchers vote for the next 3 hours. If they pass it you are paid +
            {task.rewardNerve} Nerve and +{task.rewardCoins} {plural(task.rewardCoins, "coin")}.
          </Body>
          <Body size="sm">{task.title}</Body>
        </div>
      </StepFrame>
      <ActionBar>
        {heartsRemaining > 0 ? (
          <ActionButton onClick={onDraw} loading={drawing} loadingLabel="DRAWING">
            {`DRAW NEXT FROM ${NAME[day]}`}
          </ActionButton>
        ) : null}
        <ActionButton href="/feed" variant="secondary">
          SEE THE FEED
        </ActionButton>
      </ActionBar>
    </>
  );
}

/* ============================================================== briefing */

/**
 * The mission briefing for an offered dare, ending in the two answers.
 *
 * Exported because it is purely presentational: `/play?demo=...` renders it
 * with a sample dare, so the design can be looked at without a live draw.
 */
export function TaskOffer({
  assignment,
  heartsRemaining,
  accepting,
  onAccept,
  onDecline,
}: {
  assignment: AssignmentView;
  heartsRemaining: number;
  accepting: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const { task } = assignment;
  const team = task.mode === "team";

  return (
    <article className="flex flex-col gap-5">
      <StepFrame>
        <div className="flex flex-col gap-4">
          <h2 className="m-0 font-display text-[32px] uppercase leading-none text-ink">
            {task.title}
          </h2>
          <p className="m-0 font-body text-[20px] leading-[28px] text-ink">{task.brief}</p>

          <dl className="m-0 flex flex-col">
            <Fact label="Proof" sprite="icon_camera">
              {proofShort(task)}
            </Fact>
            <Fact label="Clock" sprite="icon_clock">
              {assignment.clockMinutes} min, starts when you accept
            </Fact>
            <Fact label="Reward" sprite="icon_nerve">
              <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  +{task.rewardNerve} Nerve
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sprite name="coin_spin" scale={2} />+{task.rewardCoins}{" "}
                  {plural(task.rewardCoins, "coin")}
                </span>
              </span>
            </Fact>
            <Fact label="Hearts">
              <span className="inline-flex items-center gap-3">
                <HeartsRow remaining={heartsRemaining} total={TOTAL_HEARTS} />
                <span>
                  {heartsRemaining} of {TOTAL_HEARTS}
                </span>
              </span>
            </Fact>
          </dl>
        </div>
      </StepFrame>

      <Rules task={task} />

      <p className="m-0 font-body text-[16px] leading-6 text-ink-muted">
        Paid when the watchers pass your hand-in. If you decline, give up or
        let the clock run out, you lose 1 heart
        {team ? ` and ${task.penaltyCoins} ${plural(task.penaltyCoins, "coin")} each` : ""}.
      </p>

      {heartsRemaining === 1 ? <LastHeart /> : null}

      <ActionBar>
        <ActionButton
          onClick={onAccept}
          loading={accepting}
          loadingLabel="STARTING"
          note={`Starts the ${assignment.clockMinutes} min clock`}
        >
          ACCEPT DARE
        </ActionButton>
        <ActionButton
          variant="secondary"
          onClick={onDecline}
          disabled={accepting}
          note={heartsRemaining <= 1 ? "Your last heart" : "Costs 1 heart"}
        >
          DECLINE
        </ActionButton>
      </ActionBar>
    </article>
  );
}

function Fact({
  label,
  sprite,
  children,
}: {
  label: string;
  sprite?: "icon_camera" | "icon_clock" | "icon_nerve";
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-12 items-center gap-3 border-t-2 border-surface-3 py-2">
      <dt className="flex w-24 shrink-0 items-center gap-2 font-pixel text-[16px] uppercase tracking-[0.04em] text-ink-muted">
        {sprite ? <Sprite name={sprite} scale={2} /> : <span className="w-8" aria-hidden />}
        {label}
      </dt>
      <dd className="m-0 min-w-0 flex-1 font-body text-[16px] leading-6 text-ink">{children}</dd>
    </div>
  );
}

/** What the watchers check, and what voids a hand-in. Never hidden behind a toggle. */
function Rules({ task }: { task: PlayableTask }) {
  const criteria = task.criteria
    .map((c) => ({ ...c, text: criterionText(c) }))
    .filter((c): c is TemplateCriterion & { text: string } => c.text !== null);

  if (criteria.length === 0 && task.guards.length === 0) return null;

  return (
    <StepFrame tone="dim">
      <div className="flex flex-col gap-4">
        {criteria.length > 0 ? (
          <section className="flex flex-col gap-2">
            <h3 className="m-0 font-pixel text-[18px] uppercase tracking-[0.04em] text-ink">
              The watchers check
            </h3>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {criteria.map((c, i) => (
                <li key={c.id ?? i} className="flex items-start gap-2 font-body text-[16px] leading-6 text-ink-muted">
                  <span aria-hidden className="mt-2 size-2 shrink-0 bg-opal" />
                  <span>
                    {c.text}
                    {c.required === false ? " (optional)" : ""}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {task.guards.length > 0 ? (
          <section className="flex flex-col gap-2">
            <h3 className="m-0 font-pixel text-[18px] uppercase tracking-[0.04em] text-heart">
              Do not
            </h3>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {task.guards.map((guard) => (
                <li key={guard} className="flex items-start gap-2 font-body text-[16px] leading-6 text-ink-muted">
                  <span aria-hidden className="mt-2 size-2 shrink-0 bg-heart" />
                  {guard}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </StepFrame>
  );
}

/* ================================================================== live */

/**
 * The accepted dare: a bomb timer and one button.
 *
 * The strip of city is decoration only. The clock turns red under 10% of
 * its length; `Clock` handles its own bands and `onExpire` re-reads the
 * assignment, because the server is the one that burns the heart.
 */
function LiveDare({
  assignment,
  onHandIn,
  onExpire,
}: {
  assignment: AssignmentView;
  onHandIn: () => void;
  onExpire: () => void;
}) {
  const { task } = assignment;
  const seconds = useCountdown(assignment.expiresAt);
  const total = assignment.clockMinutes * 60;
  const urgent = seconds > 0 && seconds <= total * 0.1;
  const dead = seconds === 0;

  return (
    <article className="flex flex-col gap-5">
      <div aria-hidden className="frame-step h-36 overflow-hidden">
        <CityScene fit="cover" cast={{ player: true, spotlight: true }} className="h-full w-full" />
      </div>

      <StepFrame tone={urgent || dead ? "danger" : "pink"}>
        <div className="flex flex-col items-center gap-3 text-center" role="timer" aria-label="Time left on your dare">
          <Clock expiresAt={assignment.expiresAt} size="xl" onExpire={onExpire} />
          <p className="m-0 font-body text-[16px] leading-6 text-ink" aria-live="polite">
            {dead
              ? "Time is up. Checking with the server."
              : urgent
                ? "Under 10% left. Capture it now."
                : `${assignment.clockMinutes} min clock, running on the server.`}
          </p>
        </div>
      </StepFrame>

      <StepFrame>
        <div className="flex flex-col gap-3">
          <h2 className="m-0 font-display text-[28px] uppercase leading-none text-ink">
            {task.title}
          </h2>
          <p className="m-0 font-body text-[20px] leading-[28px] text-ink">{task.brief}</p>
          <p className="m-0 font-body text-[14px] leading-[18px] text-ink-muted">{proofText(task)}</p>
        </div>
      </StepFrame>

      <Rules task={task} />

      <ActionBar>
        <ActionButton
          onClick={onHandIn}
          note={task.proof === "photo" ? "Take the photo, then hand it in" : "Record it, then hand it in"}
        >
          CAPTURE
        </ActionButton>
      </ActionBar>
    </article>
  );
}

/**
 * The one authored moment: DARE ACCEPTED, once, over everything. A tap
 * dismisses it; reduced motion skips it, and the live state is simply there.
 */
function AcceptedMoment({ onDone }: { onDone: () => void }) {
  const reduced = usePrefersReducedMotion();
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    const id = window.setTimeout(() => done.current(), reduced ? 0 : 1800);
    return () => window.clearTimeout(id);
  }, [reduced]);

  if (reduced) return null;

  return (
    <div
      role="status"
      aria-label="Dare accepted"
      onClick={onDone}
      className="fixed inset-0 z-50 flex items-center justify-center bg-void/80"
    >
      <span className="min-[360px]:hidden">
        <Sprite name="type_dare_accepted" scale={1} />
      </span>
      <span className="hidden min-[360px]:block">
        <Sprite name="type_dare_accepted" scale={2} />
      </span>
    </div>
  );
}

/* ============================================================== fragments */

function ErrorPanel({
  title,
  error,
  retrying = false,
  onRetry,
}: {
  title: string;
  error: unknown;
  retrying?: boolean;
  onRetry?: () => void;
}) {
  const messages = errorMessages(error);
  return (
    <StepFrame tone="danger">
      <div role="alert" className="flex flex-col gap-3">
        <h2 className="m-0 font-display text-[28px] uppercase leading-none text-ink">{title}</h2>
        {messages.map((m) => (
          <p key={m} className="m-0 font-body text-[16px] leading-6 text-ink">
            {m}
          </p>
        ))}
        {onRetry ? (
          <ActionButton variant="secondary" onClick={onRetry} loading={retrying} loadingLabel="TRYING">
            TRY AGAIN
          </ActionButton>
        ) : null}
      </div>
    </StepFrame>
  );
}

/** Today's count against the nightly minimum, as a row of pips. */
function DailyProgress({ done, needed }: { done: number; needed: number }) {
  const met = done >= needed;
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="font-body text-[16px] leading-6 text-ink-muted">
        {met ? "Today's minimum met" : `${done} of ${needed} handed in today`}
      </span>
      <div
        className="flex items-center gap-1.5"
        role="img"
        aria-label={`${done} of ${needed} dares handed in today`}
      >
        {Array.from({ length: needed }, (_, index) => (
          <span key={index} className={index < done ? "size-3 bg-good" : "size-3 bg-surface-3"} />
        ))}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- helpers */

function proofShort(task: PlayableTask): string {
  if (task.proof === "photo") return "One photo";
  if (task.proof === "video") return `One video, ${MIN_VIDEO_SECONDS} s to ${MAX_VIDEO_SECONDS / 60} min`;
  return "A photo or a video";
}

/** What a hand-in must be, in the same limits the hand-in sheet enforces. */
function proofText(task: PlayableTask): string {
  const mb = (bytes: number) => Math.round(bytes / (1024 * 1024));
  const photo = `Photo: JPEG, PNG or WebP, up to ${mb(MAX_PHOTO_BYTES)} MB.`;
  const video = `Video: ${MIN_VIDEO_SECONDS} seconds to ${MAX_VIDEO_SECONDS / 60} minutes, MP4, WebM or MOV, up to ${mb(MAX_VIDEO_BYTES)} MB.`;
  const proof =
    task.proof === "photo" ? photo : task.proof === "video" ? video : `${photo} ${video}`;
  const team = task.mode === "team" ? " Both of you have to be in it." : "";
  return `${proof}${team}`;
}

function criterionText(c: TemplateCriterion): string | null {
  const text = typeof c.assert === "string" ? c.assert : c.label;
  return text && text.trim() ? text.trim() : null;
}

function plural(n: number, word: string): string {
  return n === 1 ? word : `${word}s`;
}
