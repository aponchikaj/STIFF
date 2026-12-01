"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ActionButton, StepFrame } from "@/components/opal/opal-art";
import { Sprite } from "@/components/sprite";
import { ClockBar } from "./clock";
import { Icon } from "./icon";
import { Display } from "./ui";
import {
  ApiError,
  errorMessages,
  type AssignmentView,
  type AttemptKind,
} from "@/lib/api";
import { useHandIn } from "@/lib/queries";
import { measureMedia, useCountdown } from "@/lib/hooks";
import {
  CompressionCanceled,
  preparePhoto,
  prepareVideo,
  ProbeRefusal,
} from "@/lib/compress";
import { formatBytes, formatPercent } from "@/lib/utils";

/**
 * Handing in proof.
 *
 * Used on a phone, with a clock running, by someone who wants it over with:
 *
 *   - **The file is checked before it is sent.** Type, size and duration are
 *     measured locally against the limits the backend enforces, and a bad
 *     file is refused here in plain words, not after a 40 MB upload. The
 *     server checks again: this is a courtesy, not the guard.
 *   - **Three honest stages.** Ticket, upload, confirm. Only the upload has
 *     a percentage, because only the upload can be measured. A failure says
 *     which stage broke, and RETRY keeps the file.
 *   - **The clock stays visible.** It is the reason for everything here.
 *   - **The proof is never touched.** The preview shows the file at its own
 *     aspect ratio: no filter, no scanlines, no pixelation.
 */

/* The backend's own numbers, from `media-rules.ts`. Restated rather than
 * fetched because the hand-in sheet must be able to refuse a file while
 * offline, and these change on a deploy, not at runtime. */
export const MAX_VIDEO_BYTES = 40 * 1024 * 1024;
export const MAX_PHOTO_BYTES = 12 * 1024 * 1024;
export const MIN_VIDEO_SECONDS = 5;
export const MAX_VIDEO_SECONDS = 120;
const VIDEO_MIME = ["video/mp4", "video/webm", "video/quicktime"];
const PHOTO_MIME = ["image/jpeg", "image/png", "image/webp"];

interface Measured {
  file: File;
  kind: AttemptKind;
  previewUrl: string;
  /** What was picked, before shrinking; equal to `file.size` when untouched. */
  originalBytes: number;
  width?: number;
  height?: number;
  durationSeconds?: number;
}

/** The same rules `checkMedia` applies server-side, so the answer matches. */
function reject(measured: Measured): string | null {
  const { file, kind, durationSeconds } = measured;

  const shrunk = measured.originalBytes !== file.size;

  if (kind === "photo") {
    if (!PHOTO_MIME.includes(file.type)) return "Photos must be JPEG, PNG or WebP. Pick another photo.";
    if (file.size > MAX_PHOTO_BYTES) {
      return shrunk
        ? "That photo is still over 12 MB after shrinking. Take a new one."
        : "That photo is over 12 MB and this browser could not shrink it. Take a new one.";
    }
    return null;
  }

  if (!VIDEO_MIME.includes(file.type)) {
    return "This browser could not convert that video. Record it again as MP4 or MOV.";
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return shrunk
      ? "That video is still over 40 MB after shrinking. Record a shorter one."
      : "That video is over 40 MB and this browser could not shrink it. Record a shorter one.";
  }
  if (durationSeconds === undefined) return "Could not read that video. Record it again.";
  if (durationSeconds < MIN_VIDEO_SECONDS) return "Videos must run at least 5 seconds. Record a longer one.";
  if (durationSeconds > MAX_VIDEO_SECONDS) return "Videos must be under 2 minutes. Record a shorter one.";
  return null;
}

function subscribeOnline(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/** `navigator.onLine`, live. Assumes online on the server. */
function useOnline(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
}

type Stage = "preparing" | "uploading" | "confirming";
const STAGES: { key: Stage; label: string }[] = [
  { key: "preparing", label: "Upload ticket" },
  { key: "uploading", label: "Upload" },
  { key: "confirming", label: "Confirm" },
];

export function HandInSheet({
  assignment,
  onClose,
  onDone,
}: {
  assignment: AssignmentView;
  onClose: () => void;
  /** Fires once, when the confirm lands and the attempt is real. */
  onDone?: (assignment: AssignmentView) => void;
}) {
  const handIn = useHandIn();
  const inputRef = useRef<HTMLInputElement>(null);
  const online = useOnline();
  const secondsLeft = useCountdown(assignment.expiresAt);
  const clockDead = assignment.expiresAt != null && secondsLeft === 0;

  const [measured, setMeasured] = useState<Measured | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [caption, setCaption] = useState("");

  // `useHandIn` drops back to `idle` on an error, so which step failed is
  // remembered here: the last stage it reported before that.
  const [lastStage, setLastStage] = useState<string>("idle");
  if (handIn.stage !== "idle" && handIn.stage !== lastStage) setLastStage(handIn.stage);

  const proof = assignment.task.proof;
  // Any image or video the phone makes (HEIC, HEVC, 4K). It is converted
  // below into something the server takes, at a fraction of the size.
  const accept =
    proof === "photo" ? "image/*" : proof === "video" ? "video/*" : "image/*,video/*";

  // Shrinking in progress: how far, and from what size.
  const [shrinking, setShrinking] = useState<{ fraction: number; bytes: number; kind: AttemptKind } | null>(null);
  const shrinkAbort = useRef<AbortController | null>(null);
  useEffect(() => () => shrinkAbort.current?.abort(), []);

  // Revoke the object URL when the preview changes or the sheet closes.
  // Without this each retry leaks a whole video into memory, which on a
  // phone is how the tab gets killed mid-upload.
  useEffect(() => {
    const url = measured?.previewUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [measured?.previewUrl]);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setLocalError(null);
    handIn.reset();
    setLastStage("idle");

    // A new pick cancels a shrink still running for the last one.
    shrinkAbort.current?.abort();
    const abort = new AbortController();
    shrinkAbort.current = abort;

    const kind: AttemptKind = isVideo(file) ? "video" : "photo";
    setMeasured(null);
    setShrinking({ fraction: 0, bytes: file.size, kind });

    try {
      const prepared =
        kind === "video"
          ? await prepareVideo(file, {
              signal: abort.signal,
              onProgress: (fraction) =>
                setShrinking((s) => (s ? { ...s, fraction } : s)),
              // Too short or too long is refused before the slow part: no
              // point spending a minute encoding what the server will refuse.
              onProbe: ({ durationSeconds }) =>
                durationSeconds < MIN_VIDEO_SECONDS
                  ? "Videos must run at least 5 seconds. Record a longer one."
                  : durationSeconds > MAX_VIDEO_SECONDS
                    ? "Videos must be under 2 minutes. Record a shorter one."
                    : null,
            })
          : await preparePhoto(file, abort.signal);

      // Measured off the final file, the way the server will see it. A
      // clip the encoder could not open is measured by the browser instead.
      const dimensions = await measureMedia(prepared.file);
      const next: Measured = {
        file: prepared.file,
        kind,
        previewUrl: URL.createObjectURL(prepared.file),
        originalBytes: prepared.originalBytes,
        width: dimensions.width ?? prepared.width,
        height: dimensions.height ?? prepared.height,
        durationSeconds: dimensions.durationSeconds ?? prepared.durationSeconds,
      };

      const problem = reject(next);
      if (problem) {
        URL.revokeObjectURL(next.previewUrl);
        setLocalError(problem);
        return;
      }
      setMeasured(next);
    } catch (error) {
      if (error instanceof CompressionCanceled) return;
      setLocalError(
        error instanceof ProbeRefusal
          ? error.message
          : "Could not read that file. Pick another one.",
      );
    } finally {
      if (shrinkAbort.current === abort) {
        shrinkAbort.current = null;
        setShrinking(null);
      }
    }
  }

  const busy = handIn.isPending;
  const done = handIn.stage === "done" && handIn.isSuccess;
  const failedAt = handIn.isError ? (lastStage as Stage | "idle" | "done") : null;

  // Told once, from an effect: the caller keeps the hand-in on screen after
  // the server stops returning it as the current assignment.
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);
  // Once per hand-in, guarded by a ref. Keyed on `done` alone it re-fired
  // whenever the caller re-rendered this sheet with a new `assignment`
  // object, which the caller does in `onDone`, and looped until React
  // gave up ("Maximum update depth exceeded").
  const reported = useRef(false);
  useEffect(() => {
    if (!done || reported.current) return;
    reported.current = true;
    onDoneRef.current?.(assignment);
  }, [done, assignment]);

  function close() {
    shrinkAbort.current?.abort();
    onClose();
  }

  function send() {
    if (!measured) return;
    handIn.mutate({
      assignmentId: assignment.id,
      file: measured.file,
      kind: measured.kind,
      durationSeconds: measured.durationSeconds,
      width: measured.width,
      height: measured.height,
      caption: caption.trim() || undefined,
    });
  }

  const failure = handIn.isError ? failureCopy(handIn.error, failedAt, handIn.progress, clockDead) : null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-void"
      role="dialog"
      aria-modal="true"
      aria-label="Hand in proof"
      onKeyDown={(event) => {
        if (event.key === "Escape" && !busy) close();
      }}
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col gap-5 px-4 pt-[max(env(safe-area-inset-top),1rem)]">
        <div className="flex items-start justify-between gap-4">
          <h2 className="m-0 min-w-0">
            <Display size="hero">{assignment.task.title}</Display>
          </h2>
          <button
            type="button"
            onClick={close}
            disabled={busy}
            aria-label="Close"
            className="-mr-2 flex size-12 shrink-0 items-center justify-center outline-offset-2 focus-visible:outline-2 focus-visible:outline-opal disabled:opacity-30"
          >
            <Icon name="close" size="sm" />
          </button>
        </div>

        <ClockBar
          expiresAt={assignment.expiresAt}
          totalSeconds={assignment.clockMinutes * 60}
        />

        {clockDead && !done ? (
          <Notice tone="danger" title="The clock ran out">
            The dare may already be expired. You can still try to send; if the
            server refuses it, the dare is lost and 1 heart is burned.
          </Notice>
        ) : null}

        {!online && !done ? (
          <Notice tone="danger" title="You are offline">
            Your file stays here. Reconnect, then hand it in.
          </Notice>
        ) : null}

        {done ? (
          <Done onClose={close} />
        ) : (
          <>
            {shrinking ? (
              <Shrinking
                kind={shrinking.kind}
                fraction={shrinking.fraction}
                bytes={shrinking.bytes}
                onCancel={() => shrinkAbort.current?.abort()}
              />
            ) : measured ? (
              <Preview measured={measured} />
            ) : (
              <Empty proof={proof} />
            )}

            <input
              ref={inputRef}
              type="file"
              accept={accept}
              // `capture` opens the camera directly on a phone rather than
              // the photo library. The dare is happening now; a player
              // should not have to leave, record, come back and find a file.
              capture="environment"
              className="sr-only"
              tabIndex={-1}
              onChange={(event) => {
                void onPick(event.target.files?.[0]);
                // The same file picked again must still fire `change`.
                event.target.value = "";
              }}
            />

            {measured && !busy ? (
              <label className="flex flex-col gap-2">
                <span className="font-pixel text-[16px] uppercase tracking-[0.04em] text-ink-muted">
                  Caption, optional
                </span>
                <input
                  value={caption}
                  onChange={(event) => setCaption(event.target.value)}
                  maxLength={280}
                  placeholder="Say something"
                  className="min-h-12 w-full border-2 border-surface-3 bg-surface px-3 font-body text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-opal"
                />
              </label>
            ) : null}

            {localError ? (
              <Notice tone="danger" title="That file will not work">
                {localError}
              </Notice>
            ) : null}

            {busy || failedAt ? (
              <Steps
                active={busy ? (handIn.stage as Stage) : null}
                failedAt={failedAt as Stage | null}
                progress={handIn.progress}
              />
            ) : null}

            {failure ? (
              <Notice tone="danger" title={failure.title}>
                {failure.body}
              </Notice>
            ) : null}

            <div className="sticky bottom-0 mt-auto flex flex-col gap-3 bg-void pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3">
              {measured && !shrinking ? (
                <>
                  <ActionButton
                    onClick={send}
                    loading={busy}
                    loadingLabel={busy ? stageVerb(handIn.stage) : "WORKING"}
                    disabled={!online}
                    note={
                      busy
                        ? undefined
                        : failedAt
                          ? "Your file is kept. This sends it again from the start."
                          : undefined
                    }
                  >
                    {failedAt ? "RETRY" : "HAND IN"}
                  </ActionButton>
                  <ActionButton
                    variant="secondary"
                    onClick={() => inputRef.current?.click()}
                    disabled={busy}
                  >
                    {measured.kind === "video" ? "RECORD AGAIN" : "RETAKE"}
                  </ActionButton>
                </>
              ) : (
                <ActionButton
                  onClick={() => inputRef.current?.click()}
                  disabled={shrinking !== null}
                >
                  CAPTURE
                </ActionButton>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- copy */

function stageVerb(stage: string): string {
  return stage === "uploading" ? "UPLOADING" : stage === "confirming" ? "CONFIRMING" : "GETTING TICKET";
}

/** Which step broke, and what to do about it. */
function failureCopy(
  error: unknown,
  failedAt: string | null,
  progress: number,
  clockDead: boolean,
): { title: string; body: string } {
  if (error instanceof ApiError && error.isConflict && clockDead) {
    return {
      title: "The clock ran out mid-upload",
      body: "The dare expired before your hand-in was confirmed, so it was not counted and 1 heart was burned.",
    };
  }
  const reason = errorMessages(error)[0];
  const retry = "Your file is kept. Press RETRY to send it again.";
  if (failedAt === "preparing") {
    return { title: "Could not get an upload ticket", body: `${reason} ${retry}` };
  }
  if (failedAt === "uploading") {
    return {
      title: `The upload stopped at ${formatPercent(progress)}`,
      body: `${reason} ${retry}`,
    };
  }
  if (failedAt === "confirming") {
    return {
      title: "Uploaded, but not confirmed",
      body: `The server did not confirm it, so it does not count yet. ${reason} ${retry}`,
    };
  }
  return { title: "The hand-in failed", body: `${reason} ${retry}` };
}

/* ---------------------------------------------------------------- parts */

function Notice({
  tone,
  title,
  children,
}: {
  tone: "danger" | "info";
  title: string;
  children: React.ReactNode;
}) {
  return (
    <StepFrame tone={tone} innerClassName="p-3">
      <div role="alert" className="flex flex-col gap-1">
        <p className="m-0 font-pixel text-[18px] uppercase leading-5 tracking-[0.04em] text-ink">
          {title}
        </p>
        <p className="m-0 font-body text-[16px] leading-6 text-ink-muted">{children}</p>
      </div>
    </StepFrame>
  );
}

function Empty({ proof }: { proof: AssignmentView["task"]["proof"] }) {
  return (
    <StepFrame tone="dim" innerClassName="p-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <Sprite name="icon_camera" scale={6} />
        <p className="m-0 font-body text-[16px] leading-6 text-ink">
          {proof === "photo"
            ? "Take one photo of the dare."
            : proof === "video"
              ? "Record one video of the dare, 5 seconds to 2 minutes."
              : "Take a photo or record a video of the dare."}
        </p>
        <p className="m-0 font-body text-[14px] leading-[18px] text-ink-muted">
          It is shrunk on your phone before it is sent, and stays there until you hand it in.
        </p>
      </div>
    </StepFrame>
  );
}

/** The chosen proof, at its own aspect ratio. Never filtered, cropped or covered. */
function Preview({ measured }: { measured: Measured }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="border-2 border-surface-3 bg-surface">
        {measured.kind === "video" ? (
          <video
            src={measured.previewUrl}
            controls
            playsInline
            className="mx-auto block h-auto max-h-[50dvh] w-full object-contain"
          />
        ) : (
          // Deliberately not next/image: this is a local object URL for a
          // file that exists only in this tab. The optimizer cannot see it.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={measured.previewUrl}
            alt="The photo you are about to hand in"
            className="mx-auto block h-auto max-h-[50dvh] w-full object-contain"
          />
        )}
      </div>
      <p className="m-0 font-body text-[14px] leading-[18px] text-ink-muted">
        {formatBytes(measured.file.size)}
        {measured.durationSeconds ? `, ${Math.round(measured.durationSeconds)} s` : ""}
        {measured.width ? `, ${measured.width}×${measured.height}` : ""}
        {measured.originalBytes !== measured.file.size
          ? `. Shrunk from ${formatBytes(measured.originalBytes)}.`
          : ""}
      </p>
    </div>
  );
}

function Bar({ fraction, label }: { fraction: number; label: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, fraction)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="h-4 w-full border-2 border-surface-3 bg-surface"
    >
      <div className="h-full bg-pink" style={{ width: `${pct}%` }} />
    </div>
  );
}

/**
 * The file is being made smaller before anything is sent: a real bar for a
 * video (it can take a while on a phone), none for a photo (it cannot).
 */
function Shrinking({
  kind,
  fraction,
  bytes,
  onCancel,
}: {
  kind: AttemptKind;
  fraction: number;
  bytes: number;
  onCancel: () => void;
}) {
  const video = kind === "video";
  return (
    <StepFrame tone="dim">
      <div className="flex flex-col gap-3" role="status">
        <p className="m-0 font-pixel text-[18px] uppercase tracking-[0.04em] text-ink">
          {video ? `Shrinking your video ${formatPercent(fraction)}` : "Shrinking your photo"}
        </p>
        {video ? <Bar fraction={fraction} label="Shrinking" /> : null}
        <p className="m-0 font-body text-[14px] leading-[18px] text-ink-muted">
          From {formatBytes(bytes)}. This happens on your phone; nothing is sent yet.
        </p>
        <ActionButton variant="secondary" onClick={onCancel}>
          CANCEL
        </ActionButton>
      </div>
    </StepFrame>
  );
}

/** Some browsers leave `type` empty for a .mov; the extension decides then. */
function isVideo(file: File): boolean {
  if (file.type) return file.type.startsWith("video/");
  return /\.(mp4|mov|m4v|webm|3gp|mkv)$/i.test(file.name);
}

/**
 * The three round trips and where the hand-in is in them.
 *
 * Only the upload has a percentage: the other two are one request each, and
 * a made-up number would make the real one less trustworthy.
 */
function Steps({
  active,
  failedAt,
  progress,
}: {
  active: Stage | null;
  failedAt: Stage | null;
  progress: number;
}) {
  const at = STAGES.findIndex((s) => s.key === (active ?? failedAt));
  return (
    <StepFrame tone="dim" innerClassName="p-3">
      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        {STAGES.map((step, i) => {
          const failed = failedAt === step.key;
          const working = active === step.key;
          const complete = at > i;
          const status = failed ? "Failed" : working ? "Working" : complete ? "Done" : "Waiting";
          return (
            <li key={step.key} className="flex flex-col gap-2">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden
                  className={`size-3 shrink-0 ${
                    failed
                      ? "bg-heart"
                      : working
                        ? "animate-[blink_1s_steps(2,end)_infinite] bg-pink"
                        : complete
                          ? "bg-good"
                          : "bg-surface-3"
                  }`}
                />
                <span className="flex-1 font-pixel text-[18px] uppercase tracking-[0.04em] text-ink">
                  {step.label}
                  {step.key === "uploading" && (working || failed) ? ` ${formatPercent(progress)}` : ""}
                </span>
                <span className="font-body text-[14px] text-ink-muted">{status}</span>
              </div>
              {step.key === "uploading" && (working || failed) ? (
                <Bar fraction={progress} label="Upload progress" />
              ) : null}
            </li>
          );
        })}
      </ol>
    </StepFrame>
  );
}

function Done({ onClose }: { onClose: () => void }) {
  return (
    <>
      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center" role="status">
        <Sprite name="fx_approve" scale={6} />
        <h3 className="m-0">
          <Display size="title">Handed in.</Display>
        </h3>
        <p className="m-0 max-w-[32ch] font-body text-[20px] leading-[28px] text-ink">
          Watchers vote for the next 3 hours.
        </p>
      </div>
      <div className="sticky bottom-0 bg-void pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3">
        <ActionButton onClick={onClose}>DONE</ActionButton>
      </div>
    </>
  );
}
