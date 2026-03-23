"use client";

import { useMemo, useState } from "react";
import { VariantCard, VariantCardVersion, VariantCardReviewEvent } from "@/components/variant-card";
import { ComparisonModal } from "@/components/comparison-modal";
import { createClient } from "@/lib/supabase/client";
import { useBrand } from "@/components/brand-context";

type RawVariant = {
  id: string;
  approved_content_id: string;
  channel: string;
  audience: string;
  tone: string;
  status: string;
  generated_text: string;
  version?: number | null;
  parent_variant_id?: string | null;
  last_review_feedback?: string | null;
  last_review_score?: number | null;
  last_reviewed_by?: string | null;
  created_at: string;
  approved_content?: { title?: string | null; brand_id?: string | null } | null;
};

type ReviewGridProps = {
  variants: RawVariant[];
};

export function ReviewGrid({ variants }: ReviewGridProps) {
  const { activeBrandId, brands } = useBrand();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [compareOpen, setCompareOpen] = useState(false);
  const [comparePair, setComparePair] = useState<{
    left?: VariantCardVersion;
    right?: VariantCardVersion;
  }>({});

  // Filter variants by active brand
  const filteredVariants = useMemo(() => {
    // Se não houver brands disponíveis, mostrar tudo
    if (brands.length === 0) return variants;
    
    // Se não houver brand selecionada, mostrar tudo
    if (!activeBrandId) return variants;
    
    // Filtrar por brand específica
    return variants.filter(
      (v) =>
        (v.approved_content as { brand_id?: string | null } | null)?.brand_id ===
        activeBrandId,
    );
  }, [variants, activeBrandId, brands]);

  // Group variants by family (parent + children)
  const families = useMemo(() => {
    const byId = new Map<string, RawVariant>();
    filteredVariants.forEach((v) => byId.set(v.id, v));

    const rootIds = new Set<string>();
    const familyMap = new Map<string, RawVariant[]>();

    filteredVariants.forEach((v) => {
      const parentId = v.parent_variant_id ?? v.id;
      const rootId = byId.get(parentId)?.parent_variant_id
        ? byId.get(parentId)!.parent_variant_id!
        : parentId;
      rootIds.add(rootId);
      const arr = familyMap.get(rootId) ?? [];
      arr.push(v);
      familyMap.set(rootId, arr);
    });

    const result: { rootId: string; items: RawVariant[] }[] = [];
    familyMap.forEach((items, rootId) => {
      result.push({
        rootId,
        items: [...items].sort(
          (a, b) => (b.version ?? 1) - (a.version ?? 1),
        ),
      });
    });

    return result;
  }, [filteredVariants]);

  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCompare = async (versionIds: string[]) => {
    if (versionIds.length !== 2) return;
    const supabase = createClient();
    const { data, error } = await supabase
      .from("content_variants")
      .select("id, generated_text, version, created_at")
      .in("id", versionIds);

    if (error || !data || data.length !== 2) return;

    const [a, b] = data as any[];
    const left = {
      id: a.id,
      version: a.version ?? 1,
      generated_text: a.generated_text,
      status: "",
      created_at: a.created_at,
    } as VariantCardVersion;
    const right = {
      id: b.id,
      version: b.version ?? 1,
      generated_text: b.generated_text,
      status: "",
      created_at: b.created_at,
    } as VariantCardVersion;

    const [older, newer] =
      (left.version ?? 1) <= (right.version ?? 1) ? [left, right] : [right, left];

    setComparePair({ left: older, right: newer });
    setCompareOpen(true);
  };

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6 mt-4">
        {families.map(({ rootId, items }) => {
          const latest = items[0];
          const versions: VariantCardVersion[] = items.map((v) => ({
            id: v.id,
            version: v.version ?? 1,
            generated_text: v.generated_text,
            status: v.status,
            created_at: v.created_at,
            last_review_feedback: v.last_review_feedback,
            last_review_score: v.last_review_score,
            last_reviewed_by: v.last_reviewed_by,
          }));

          const reviewEvents: VariantCardReviewEvent[] = [];

          return (
            <VariantCard
              key={rootId}
              id={latest.id}
              sourceTitle={
                (latest.approved_content as { title?: string | null } | null)
                  ?.title ?? "—"
              }
              approvedContentId={latest.approved_content_id}
              channel={latest.channel}
              audience={latest.audience}
              tone={latest.tone}
              status={latest.status}
              currentVersion={latest.version ?? 1}
              totalVersions={versions.length}
              latestFeedback={latest.last_review_feedback}
              latestScore={latest.last_review_score}
              createdAt={latest.created_at}
              versions={versions}
              reviewEvents={reviewEvents}
              selected={selected.has(latest.id)}
              onSelect={toggleOne}
              onCompare={handleCompare}
            />
          );
        })}
      </div>

      {comparePair.left && comparePair.right && (
        <ComparisonModal
          open={compareOpen}
          onOpenChange={setCompareOpen}
          leftText={comparePair.left.generated_text}
          rightText={comparePair.right.generated_text}
          leftMeta={{
            id: comparePair.left.id,
            label: "Anterior",
            version: comparePair.left.version,
            created_at: comparePair.left.created_at,
          }}
          rightMeta={{
            id: comparePair.right.id,
            label: "Atual",
            version: comparePair.right.version,
            created_at: comparePair.right.created_at,
          }}
        />
      )}
    </>
  );
}

