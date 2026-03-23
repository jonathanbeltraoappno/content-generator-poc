import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id: variantId } = await params;

    // 1. Verify user is authenticated
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Get the variant and its approved content (current base variant)
    const { data: baseVariant, error: variantError } = await supabase
      .from("content_variants")
      .select(
        `
        id,
        approved_content_id,
        version,
        channel,
        audience,
        tone,
        last_review_feedback,
        approved_content (
          id,
          title,
          body,
          brand_id,
          brands (
            id,
            name,
            description,
            target_audience,
            brand_tone,
            key_categories
          )
        )
      `
      )
      .eq("id", variantId)
      .single();

    if (variantError || !baseVariant) {
      return NextResponse.json(
        { error: "Variant not found or access denied" },
        { status: 404 }
      );
    }

    // 3. Parse request body for optional feedback override
    const body = await req.json();
    const feedbackToUse =
      body.feedback || baseVariant.last_review_feedback || "";

    // 4. Build enhanced prompt with brand context and feedback
    const approvedContent = baseVariant.approved_content as any;
    const brand = approvedContent?.brands;

    let prompt = `Please adapt the following brand content for the specified audience, channel, and tone:\n\nBase Content: ${approvedContent.body}\n\nTarget Audience: ${baseVariant.audience}\nChannel: ${baseVariant.channel}\nTone: ${baseVariant.tone}\n\n`;

    // Add brand context if available
    if (brand) {
      prompt += `Brand Context:\n`;
      prompt += `- Brand Name: ${brand.name}\n`;
      prompt += `- Description: ${brand.description}\n`;
      prompt += `- Target Audience: ${brand.target_audience}\n`;
      prompt += `- Brand Tone: ${brand.brand_tone}\n`;
      if (brand.key_categories?.length > 0) {
        prompt += `- Key Categories: ${brand.key_categories.join(", ")}\n`;
      }
      prompt += `\n`;
    }

    // Add feedback context if available
    if (feedbackToUse) {
      prompt += `Previous Feedback:\n${feedbackToUse}\n\nPlease address the feedback above in your regenerated content.\n\n`;
    }

    prompt += `Generate an audience-specific content variant that maintains brand consistency while optimizing for the target parameters.`;

    // 5. Call n8n webhook
    const baseUrl = process.env.N8N_BASE_WEBHOOK_URL;
    if (!baseUrl) {
      return NextResponse.json(
        { error: "N8N_BASE_WEBHOOK_URL not configured" },
        { status: 500 }
      );
    }

    const n8nRes = await fetch(`${baseUrl}/regenerate-content`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        baseContent: approvedContent.body,
        previousText: baseVariant.generated_text,
        feedback: feedbackToUse,
        targetAudience: baseVariant.audience,
        channel: baseVariant.channel,
        tone: baseVariant.tone,
        brandContext: brand
          ? {
              name: brand.name,
              description: brand.description,
              targetAudience: brand.target_audience,
              tone: brand.brand_tone,
              categories: brand.key_categories || [],
            }
          : null,
      }),
    });

    if (!n8nRes.ok) {
      const text = await n8nRes.text();
      return NextResponse.json(
        {
          error: `Variant service returned ${n8nRes.status}. ${text.slice(0, 150)}`,
        },
        { status: 502 }
      );
    }

    const n8nData = await n8nRes.json();

    // 6. Parse response (support multiple formats)
    let newText = "";
    if (n8nData.variants && Array.isArray(n8nData.variants)) {
      newText = n8nData.variants[0]?.text || "";
    } else if (n8nData.text) {
      newText = n8nData.text;
    } else if (n8nData.output) {
      newText = n8nData.output;
    } else if (n8nData.result) {
      newText = n8nData.result;
    }

    if (!newText) {
      return NextResponse.json(
        { error: "No content returned from variant service" },
        { status: 502 }
      );
    }

    // 7. Get the highest version number in this variant family
    const { data: familyVersions, error: versionError } = await supabase
      .from("content_variants")
      .select("version")
      .eq("approved_content_id", baseVariant.approved_content_id)
      .order("version", { ascending: false })
      .limit(1);

    const maxVersion = familyVersions?.[0]?.version || baseVariant.version || 1;
    const nextVersion = maxVersion + 1;

    // 8. Create a new version row instead of overwriting the existing one
    const { data: newVersion, error: insertError } = await supabase
      .from("content_variants")
      .insert({
        approved_content_id: baseVariant.approved_content_id,
        parent_variant_id: baseVariant.id,
        version: nextVersion,
        channel: baseVariant.channel,
        audience: baseVariant.audience,
        tone: baseVariant.tone,
        status: "in_review",
        generated_text: newText,
        last_review_feedback: null,
        last_review_score: null,
        last_reviewed_by: null,
        last_reviewed_at: null,
      })
      .select()
      .single();

    if (insertError || !newVersion) {
      console.error("Insert error:", insertError);
      return NextResponse.json(
        { 
          error: "Failed to create new variant version",
          details: insertError?.message || "Unknown error"
        },
        { status: 500 }
      );
    }

    // 9. Log regeneration event with snapshot and version metadata
    await supabase.from("variant_review_events").insert({
      variant_id: newVersion.id,
      reviewer_id: user.id,
      action: "regenerated",
      feedback: feedbackToUse,
      score: null,
      version_number: newVersion.version ?? null,
      content_snapshot: newText,
    });

    return NextResponse.json({
      success: true,
      variant: newVersion,
    });
  } catch (error) {
    console.error("Regenerate error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
