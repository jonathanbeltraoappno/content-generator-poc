"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const VALID_STATUSES = ["draft", "in_review", "approved", "rejected"] as const;

export async function submitVariantReviewAction(formData: FormData) {
  const variantId = (formData.get("variantId") as string)?.trim();
  const feedback = (formData.get("feedback") as string | null)?.trim() || null;
  const scoreRaw = (formData.get("score") as string | null)?.trim();
  const score = scoreRaw ? Number(scoreRaw) : null;
  const status = (formData.get("status") as string | null)?.trim() || null;

  if (!variantId) {
    return;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return;
  }

  const updateData: Record<string, unknown> = {
    last_review_feedback: feedback,
    last_review_score: score,
    last_reviewed_by: user.id,
    last_reviewed_at: new Date().toISOString(),
  };

  if (status && VALID_STATUSES.includes(status as (typeof VALID_STATUSES)[number])) {
    updateData.status = status;
  }

  const { error } = await supabase
    .from("content_variants")
    .update(updateData)
    .eq("id", variantId);

  if (!error) {
    await supabase.from("variant_review_events").insert({
      variant_id: variantId,
      reviewer_id: user.id,
      action: "reviewed",
      feedback: feedback ?? "",
      score,
    });

    revalidatePath("/review");
    revalidatePath(`/review/${variantId}`);
  }
}

export async function updateVariantStatusAction(formData: FormData) {
  const variantId = (formData.get("variantId") as string)?.trim();
  const status = (formData.get("status") as string)?.trim();
  const feedback = (formData.get("feedback") as string | null)?.trim() || null;
  const scoreRaw = (formData.get("score") as string | null)?.trim();
  const score = scoreRaw ? Number(scoreRaw) : null;

  if (!variantId || !status || !VALID_STATUSES.includes(status as (typeof VALID_STATUSES)[number])) {
    return;
  }

  const supabase = await createClient();
  // Fetch current status so we can log transitions if needed
  const { data: existing } = await supabase
    .from("content_variants")
    .select("status")
    .eq("id", variantId)
    .single();

  const { error } = await supabase
    .from("content_variants")
    .update({ status })
    .eq("id", variantId);

  if (!error) {
    // If this is a review transition and we have feedback/score, snapshot and log event
    if ((status === "approved" || status === "rejected") && (feedback || score !== null)) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        await supabase
          .from("content_variants")
          .update({
            last_review_feedback: feedback,
            last_review_score: score,
            last_reviewed_by: user.id,
            last_reviewed_at: new Date().toISOString(),
          })
          .eq("id", variantId);

        await supabase.from("variant_review_events").insert({
          variant_id: variantId,
          reviewer_id: user.id,
          feedback: feedback ?? "",
          score,
          from_status: existing?.status ?? "unknown",
          to_status: status,
        });
      }
    }

    revalidatePath("/review");
    revalidatePath("/export");
  }
}

export async function updateVariantStatusBulkAction(formData: FormData) {
  const variantIdsRaw = formData.get("variantIds") as string | null;
  const status = (formData.get("status") as string)?.trim();

  if (!variantIdsRaw || !status || !VALID_STATUSES.includes(status as (typeof VALID_STATUSES)[number])) {
    return;
  }

  let variantIds: string[];
  try {
    variantIds = JSON.parse(variantIdsRaw) as string[];
    if (!Array.isArray(variantIds) || variantIds.length === 0) return;
  } catch {
    return;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("content_variants")
    .update({ status })
    .in("id", variantIds);

  if (!error) {
    revalidatePath("/review");
    revalidatePath("/export");
  }
}
