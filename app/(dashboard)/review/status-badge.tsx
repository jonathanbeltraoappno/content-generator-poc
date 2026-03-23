"use client";

const statusStyles: Record<string, string> = {
  draft: "status-draft",
  in_review: "status-in-review",
  approved: "status-approved",
  rejected: "status-rejected",
};

export function StatusBadge({ status }: { status: string }) {
  const label = status.replace("_", " ");
  const base =
    "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium capitalize";
  const style = statusStyles[status] ?? "bg-muted text-muted-foreground";

  return <span className={`${base} ${style}`}>{label}</span>;
}

