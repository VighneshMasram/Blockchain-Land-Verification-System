import { CheckCircle2, Circle, Clock3, XCircle } from "lucide-react";

export type TimelineDocument = {
  id: number;
  file_name: string;
  uploaded_at?: string | null;
};

export type TimelineRecord = {
  record_id: string;
  survey_number?: string | null;
  status: string;
  created_at?: string | null;
  reviewed_at?: string | null;
  reviewed_by_name?: string | null;
  rejection_reason?: string | null;
  blockchain_hash?: string | null;
  verified_at?: number | null;
  documents?: TimelineDocument[];
};

type TimelineEvent = {
  title: string;
  detail?: string;
  timestamp?: string | number | null;
  state: "complete" | "active" | "upcoming" | "rejected";
};

function formatTime(value?: string | number | null): string {
  if (value == null) return "Time not recorded";
  const date = typeof value === "number" ? new Date(value * 1000) : new Date(value);
  if (Number.isNaN(date.getTime())) return "Time not recorded";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function VerificationTimeline({ record }: { record: TimelineRecord }) {
  const isRejected = record.status === "rejected";
  const isApproved = record.status === "approved";
  const documents = record.documents ?? [];
  const latestDocument = documents
    .map((document) => document.uploaded_at)
    .filter((timestamp): timestamp is string => Boolean(timestamp))
    .sort()
    .at(-1);

  const events: TimelineEvent[] = [
    {
      title: "Land Registration Submitted",
      timestamp: record.created_at,
      state: "complete",
    },
    {
      title: "Documents Uploaded",
      detail: documents.length ? `${documents.length} document${documents.length === 1 ? "" : "s"} on record` : undefined,
      timestamp: latestDocument,
      state: documents.length ? "complete" : record.status === "pending" ? "active" : "upcoming",
    },
    {
      title: isRejected ? "Application Rejected" : "Officer Review",
      detail: isRejected
        ? [record.reviewed_by_name, record.rejection_reason].filter(Boolean).join(" · ") || "Decision recorded"
        : record.reviewed_by_name
        ? `Reviewed by ${record.reviewed_by_name}`
        : undefined,
      timestamp: record.reviewed_at,
      state: isRejected ? "rejected" : record.reviewed_at ? "complete" : record.status === "pending" && documents.length ? "active" : "upcoming",
    },
  ];

  if (!isRejected) {
    events.push({
      title: "Blockchain Transaction Generated",
      detail: record.blockchain_hash ? "Sepolia transaction confirmed" : undefined,
      timestamp: record.verified_at,
      state: record.blockchain_hash ? "complete" : isApproved ? "active" : "upcoming",
    });
    events.push({
      title: record.status === "transferred" ? "Ownership Transferred" : "Property Approved",
      timestamp: record.verified_at ?? record.reviewed_at,
      state: isApproved || record.status === "transferred" ? "complete" : "upcoming",
    });
  }

  return (
    <ol className="space-y-0">
      {events.map((event, index) => {
        const Icon = event.state === "rejected"
          ? XCircle
          : event.state === "complete"
          ? CheckCircle2
          : event.state === "active"
          ? Clock3
          : Circle;
        const color = event.state === "rejected"
          ? "text-rose-600"
          : event.state === "complete"
          ? "text-emerald-600"
          : event.state === "active"
          ? "text-amber-600"
          : "text-slate-300";

        return (
          <li key={`${event.title}-${index}`} className="relative flex gap-3 pb-5 last:pb-0">
            {index < events.length - 1 ? (
              <span className="absolute left-[9px] top-5 h-full w-px bg-slate-200" aria-hidden="true" />
            ) : null}
            <Icon className={`relative z-10 h-5 w-5 shrink-0 bg-white ${color}`} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className={`text-sm font-semibold ${event.state === "upcoming" ? "text-slate-500" : "text-slate-900"}`}>
                  {event.title}
                </p>
                <time className="text-xs text-slate-500">{formatTime(event.timestamp)}</time>
              </div>
              {event.detail ? <p className="mt-1 break-words text-sm text-slate-600">{event.detail}</p> : null}
              {event.state === "active" ? <p className="mt-1 text-xs font-medium text-amber-700">In progress</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}