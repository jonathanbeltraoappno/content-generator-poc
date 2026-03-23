import { getVariantsWithVersions } from "./queries";
import { ReviewGrid } from "./review-grid";

export default async function ReviewPage() {
  const variants = await getVariantsWithVersions();

  const total = variants.length;
  const approvedCount = variants.filter((v) => v.status === "approved").length;
  const inReviewCount = variants.filter((v) => v.status === "in_review").length;
  const rejectedCount = variants.filter((v) => v.status === "rejected").length;

  return (
    <div>
      <h1 className="text-2xl font-semibold">Review Variants</h1>
      <p className="text-muted-foreground mt-1">
        Review, compare, and iterate on generated content variants with rich
        visual feedback.
      </p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mt-4">
        <StatCard label="Total variants" value={total} />
        <StatCard label="Approved" value={approvedCount} tone="success" />
        <StatCard label="In review" value={inReviewCount} tone="warning" />
        <StatCard label="Rejected" value={rejectedCount} tone="danger" />
      </div>

      {variants.length === 0 ? (
        <p className="text-muted-foreground mt-4">
          No variants yet. Generate some from the Generate page.
        </p>
      ) : (
        <ReviewGrid variants={variants} />
      )}
    </div>
  );
}

type StatCardProps = {
  label: string;
  value: number;
  tone?: "success" | "warning" | "danger";
};

function StatCard({ label, value, tone }: StatCardProps) {
  const toneClasses =
    tone === "success"
      ? "border-emerald-500/40 bg-emerald-500/5"
      : tone === "warning"
      ? "border-amber-500/40 bg-amber-500/5"
      : tone === "danger"
      ? "border-red-500/40 bg-red-500/5"
      : "border-border bg-muted/40";

  return (
    <div
      className={`rounded-xl border px-3 py-2 md:px-4 md:py-3 flex flex-col justify-between ${toneClasses}`}
    >
      <span className="text-[11px] md:text-xs text-muted-foreground">
        {label}
      </span>
      <span className="mt-1 text-lg md:text-xl font-semibold">{value}</span>
    </div>
  );
}
