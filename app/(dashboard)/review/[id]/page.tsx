import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/app/(dashboard)/review/status-badge";
import { ReviewForm } from "./review-form";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function ReviewDetailPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  // Load the current variant with its approved content
  const { data: variant, error } = await supabase
    .from("content_variants")
    .select(
      `
      id,
      approved_content_id,
      channel,
      audience,
      tone,
      status,
      generated_text,
      version,
      parent_variant_id,
      last_review_feedback,
      last_review_score,
      last_reviewed_by,
      last_reviewed_at,
      created_at,
      approved_content (
        id,
        title,
        body,
        brand_id
      )
    `,
    )
    .eq("id", id)
    .single();

  if (error || !variant) {
    notFound();
  }

  // Load all versions for the same approved_content (family view)
  const { data: versions } = await supabase
    .from("content_variants")
    .select(
      `
      id,
      version,
      status,
      generated_text,
      created_at,
      last_review_feedback,
      last_review_score,
      last_reviewed_by
    `,
    )
    .eq("approved_content_id", variant.approved_content_id)
    .order("version", { ascending: false });

  // Load review events for this specific variant id
  const { data: events } = await supabase
    .from("variant_review_events")
    .select(
      `
      id,
      action,
      feedback,
      score,
      version_number,
      created_at,
      reviewer_id
    `,
    )
    .eq("variant_id", id)
    .order("created_at", { ascending: false });

  const approvedContent = (variant as any).approved_content as
    | {
        id: string;
        title: string;
        body: string;
        brand_id: string | null;
      }
    | null;

  const createdAt = new Date(variant.created_at).toLocaleString();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Variant detail</h1>
        <p className="text-muted-foreground mt-1">
          Review this variant, add feedback, and optionally regenerate a new
          version via n8n.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="space-y-2">
            <div className="text-sm text-muted-foreground">
              {approvedContent?.title ?? "Untitled content"}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline" className="px-2 py-0.5">
                Channel: {variant.channel}
              </Badge>
              <Badge variant="outline" className="px-2 py-0.5">
                Audience: {variant.audience}
              </Badge>
              <Badge variant="outline" className="px-2 py-0.5">
                Tone: {variant.tone}
              </Badge>
              <span className="mx-1">•</span>
              <span>Version v{variant.version ?? 1}</span>
              <span className="mx-1">•</span>
              <span>Created at {createdAt}</span>
              <span className="mx-1">•</span>
              <StatusBadge status={variant.status} />
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <section className="space-y-2">
            <h2 className="text-sm font-medium text-muted-foreground">
              Generated content
            </h2>
            <div className="prose prose-sm max-w-none whitespace-pre-wrap rounded-md border bg-muted/40 px-3 py-2">
              {variant.generated_text}
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-medium text-muted-foreground">
              Review
            </h2>
            <ReviewForm
              variantId={variant.id}
              initialStatus={variant.status}
              initialFeedback={variant.last_review_feedback}
              initialScore={variant.last_review_score}
            />
          </section>

          {versions && versions.length > 1 && (
            <section className="space-y-2">
              <h2 className="text-sm font-medium text-muted-foreground">
                Version history ({versions.length})
              </h2>
              <div className="space-y-2 text-xs">
                {versions.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between rounded-md border bg-background/60 px-3 py-2"
                  >
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            v.id === variant.id ? "default" : "outline"
                          }
                          className="h-5 px-2 text-[11px]"
                        >
                          v{v.version ?? 1}
                          {v.id === variant.id && (
                            <span className="ml-1 text-[9px] uppercase tracking-wide opacity-80">
                              current
                            </span>
                          )}
                        </Badge>
                        <StatusBadge status={v.status} />
                      </div>
                      {v.last_review_feedback && (
                        <div className="text-[11px] text-muted-foreground line-clamp-2">
                          {v.last_review_feedback}
                        </div>
                      )}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {new Date(v.created_at).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {events && events.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-sm font-medium text-muted-foreground">
                Review activity
              </h2>
              <div className="space-y-1.5 text-xs">
                {events.map((e) => (
                  <div
                    key={e.id}
                    className="flex items-start justify-between rounded-md border bg-background/40 px-3 py-1.5"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="px-1.5 py-0.5">
                          {e.action}
                        </Badge>
                        {e.version_number != null && (
                          <span className="text-[10px] text-muted-foreground">
                            v{e.version_number}
                          </span>
                        )}
                      </div>
                      {e.feedback && (
                        <div className="text-[11px] text-muted-foreground line-clamp-2">
                          {e.feedback}
                        </div>
                      )}
                    </div>
                    <div className="text-[10px] text-muted-foreground text-right">
                      {new Date(e.created_at).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

