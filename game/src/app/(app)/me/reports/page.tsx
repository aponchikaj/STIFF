"use client";

import { BackLink } from "@/components/nav";
import { Empty, ErrorNote, Loading, Screen } from "@/components/ui";
import type { ReportStatus, ReportView } from "@/lib/api";
import { useMyReports, useWithdrawReport } from "@/lib/queries";
import { cn, formatAgo } from "@/lib/utils";

/**
 * Reports you filed, and what came of them.
 *
 * Deliberately shows the outcome rather than only the status. Someone who
 * reports a clip wants to know whether anything happened: `action_taken`
 * against `no_action` is the answer, and `reporterMessage` is whatever an
 * admin chose to say beyond it. Hiding that is how a reporting system
 * stops being used.
 *
 * It never reveals *what* was done to the other account. That is between
 * them and the moderators.
 */

const STATUS_WORD: Record<ReportStatus, { word: string; cls: string }> = {
  open: { word: "Open", cls: "bg-caution text-void" },
  reviewing: { word: "Being reviewed", cls: "bg-cyan text-void" },
  resolved: { word: "Resolved", cls: "bg-good text-void" },
  dismissed: { word: "Dismissed", cls: "bg-surface-3 text-ink" },
  withdrawn: { word: "Withdrawn", cls: "bg-surface-3 text-ink" },
};

export default function MyReportsPage() {
  const reports = useMyReports(50);

  return (
    <main className="pb-[max(2rem,env(safe-area-inset-bottom))]">
      <Screen width="md" className="flex flex-col gap-6 py-4">
        <BackLink href="/me">You</BackLink>

        <header className="flex flex-col gap-2">
          <h1 className="font-display text-[48px] uppercase leading-[42px] text-ink">Reports</h1>
          <p className="font-body text-[16px] leading-[22px] text-ink-muted">
            What you flagged, and what came of it.
          </p>
        </header>

        {reports.isLoading ? (
          <Loading />
        ) : reports.isError ? (
          <ErrorNote>Your reports could not be loaded. Try again in a moment.</ErrorNote>
        ) : (reports.data?.length ?? 0) === 0 ? (
          <Empty icon="warning" title="You have not reported anything">
            Long-press a hand-in or a comment to flag it.
          </Empty>
        ) : (
          <ul className="flex flex-col divide-y-2 divide-surface-2">
            {reports.data?.map((report) => (
              <ReportRow key={report.id} report={report} />
            ))}
          </ul>
        )}
      </Screen>
    </main>
  );
}

function ReportRow({ report }: { report: ReportView }) {
  const withdraw = useWithdrawReport();
  // Only a report still on the queue can be taken back.
  const withdrawable = report.status === "open" || report.status === "reviewing";
  const status = STATUS_WORD[report.status];

  return (
    <li className="flex flex-col gap-2 py-4">
      <div className="flex items-center justify-between gap-3">
        <span className={cn("px-2 py-0.5 font-pixel text-[16px] uppercase leading-4 tracking-[0.04em]", status.cls)}>
          {status.word}
        </span>
        <span className="font-body text-[14px] text-ink-muted">
          {formatAgo(report.createdAt) === "now" ? "just now" : `${formatAgo(report.createdAt)} ago`}
        </span>
      </div>

      <p className="font-body text-[16px] leading-[22px] text-ink">{report.reasonLabel}</p>
      <p className="font-body text-[14px] leading-[20px] text-ink-muted">
        {report.targetType.replace("_", " ")}: {report.about}
      </p>

      {report.details ? (
        <p className="font-body text-[16px] leading-[22px] text-ink-muted">{report.details}</p>
      ) : null}

      {/* the outcome, which is the thing a reporter actually came for */}
      {report.outcome ? (
        <p className="font-body text-[16px] leading-[22px] text-ink">
          Outcome: {report.outcome === "action_taken" ? "action was taken." : "no action taken."}
        </p>
      ) : null}

      {report.reporterMessage ? (
        <p className="border-2 border-surface-3 bg-surface-2 px-3 py-2 font-body text-[16px] leading-[22px] text-ink frame-step">
          {report.reporterMessage}
        </p>
      ) : null}

      {withdrawable ? (
        <div>
          <button
            type="button"
            disabled={withdraw.isPending}
            onClick={() => withdraw.mutate(report.id)}
            className="min-h-11 bg-surface-3 px-4 font-pixel text-[18px] uppercase leading-5 tracking-[0.04em] text-ink frame-step hover:bg-surface-2 disabled:opacity-50"
          >
            {withdraw.isPending ? "Taking it back" : "Take it back"}
          </button>
        </div>
      ) : null}
    </li>
  );
}
