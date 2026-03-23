import { createClient } from "@/lib/supabase/server";

export async function getVariantsWithVersions() {
  const supabase = await createClient();

  const { data, error } = await supabase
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
      created_at,
      approved_content (
        title,
        brand_id
      )
    `,
    )
    .order("created_at", { ascending: false });

  if (error || !data) {
    return [];
  }

  return data;
}


