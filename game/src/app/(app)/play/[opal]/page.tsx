"use client";

import { notFound, useParams } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/nav";
import {
  ActionButton,
  OpalStageArt,
  StepFrame,
  TIER_LINE,
} from "@/components/opal/opal-art";
import { Body, Display } from "@/components/ui";
import type { SeasonDay } from "@/lib/api";
import { opalsAt, splitDuration } from "@/lib/opal-clock";
import {
  DemoTask,
  OpenOpal,
  usePlaySeason,
  Waiting,
} from "../shared";

/**
 * `/play/001`: inside an opal. A mission briefing first (the dare, how it is
 * proved, what it pays, your hearts), then ACCEPT DARE or DECLINE, then the
 * live dare with its clock. `TaskArea` owns those states.
 *
 * Only the open opal has a dare. A locked or closed one, reached by a typed
 * URL or a stale tab, says so and points back; the server would refuse the
 * draw anyway, with the same words.
 */
export default function OpalTaskPage() {
  return (
    <Suspense fallback={<Waiting label="OPENING" />}>
      <OpalTaskScreen />
    </Suspense>
  );
}

const DAYS: Record<string, SeasonDay> = { "001": 1, "002": 2, "003": 3 };

function OpalTaskScreen() {
  const params = useParams<{ opal: string }>();
  const day = DAYS[params?.opal ?? ""] ?? null;
  const { season, now, dashboard, demo, loading } = usePlaySeason();
  const backHref = demo ? `/play?demo=${demo}` : "/play";

  if (loading) return <Waiting label="OPENING" />;

  // A season has three. Anything else is the 404, the game's own one.
  if (day === null) notFound();

  const opal = opalsAt(season, now)[day - 1];

  if (opal.state !== "open") {
    const closed = opal.state === "closed";
    return (
      <main className="mx-auto flex min-h-[70dvh] w-full max-w-[560px] flex-col justify-center gap-6 px-4 py-6">
        <StepFrame tone="dim">
          <div className="flex flex-col items-center gap-4 text-center">
            <OpalStageArt state={opal.state} scale={4} />
            <h1 className="m-0">
              <Display size="title">{`Opal ${opal.name} is ${closed ? "closed" : "locked"}`}</Display>
            </h1>
            <Body size="md" className="max-w-[40ch]">
              {closed
                ? "Its dares are gone and it will not open again."
                : opal.opensAt !== null && now !== null
                  ? `Its dare stays sealed until it opens, in ${short(opal.opensAt - now)}.`
                  : "Its dare stays sealed until it opens."}
            </Body>
          </div>
        </StepFrame>
        <ActionButton href={backHref}>BACK TO THE OPALS</ActionButton>
      </main>
    );
  }

  const left = opal.closesAt !== null && now !== null ? opal.closesAt - now : null;

  return (
    <main className="mx-auto flex w-full max-w-[560px] flex-col gap-5 px-4 pb-32 pt-2">
      <BackLink href={backHref}>Opals</BackLink>

      <header className="flex items-center gap-4">
        <OpalStageArt state="open" scale={3} />
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="m-0">
            <Display size="title">{`Opal ${opal.name}`}</Display>
          </h1>
          <p className="m-0 font-body text-[14px] leading-[18px] text-ink-muted">
            {TIER_LINE[day]}
            {left !== null ? ` · closes in ${short(left)}` : ""}
          </p>
        </div>
      </header>

      {demo ? <DemoTask day={day} /> : <OpenOpal day={day} dashboard={dashboard} />}
    </main>
  );
}

/** "21h 59m", "43m 05s". */
function short(ms: number): string {
  const { days, hours, minutes, seconds } = splitDuration(ms);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  if (minutes > 0) return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
  return `${seconds}s`;
}
