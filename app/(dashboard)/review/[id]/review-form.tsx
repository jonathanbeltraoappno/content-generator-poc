"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { submitVariantReviewAction } from "@/app/(dashboard)/review/actions";

type ReviewFormProps = {
  variantId: string;
  initialStatus: string;
  initialFeedback?: string | null;
  initialScore?: number | null;
};

const STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "in_review", label: "In review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
] as const;

export function ReviewForm({
  variantId,
  initialStatus,
  initialFeedback,
  initialScore,
}: ReviewFormProps) {
  const router = useRouter();
  const [feedback, setFeedback] = useState(initialFeedback ?? "");
  const [score, setScore] = useState<string>(initialScore != null ? String(initialScore) : "");
  const [status, setStatus] = useState<string>(initialStatus || "in_review");
  const [pending, startTransition] = useTransition();
  const [regenerating, setRegenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegenerate = async () => {
    setError(null);
    setRegenerating(true);
    try {
      const res = await fetch(`/api/variants/${variantId}/regenerate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Failed to regenerate variant");
        return;
      }

      // After regeneration, refresh the page to show the new version
      router.refresh();
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <div className="space-y-3">
      <form
        action={submitVariantReviewAction}
        className="space-y-3"
      >
        <input type="hidden" name="variantId" value={variantId} />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label htmlFor="status">Status</Label>
            <Select
              name="status"
              value={status}
              onValueChange={setStatus}
            >
              <SelectTrigger id="status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="score">Score (1-5)</Label>
            <Input
              id="score"
              name="score"
              type="number"
              min={1}
              max={5}
              value={score}
              onChange={(e) => setScore(e.target.value)}
              placeholder="Optional"
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor="feedback">Feedback / topics to change</Label>
          <Textarea
            id="feedback"
            name="feedback"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            rows={4}
            placeholder="Write the review notes, what should change, specific guidance for regeneration..."
          />
        </div>

        {error && (
          <div className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving review..." : "Save review"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={regenerating}
            onClick={() =>
              startTransition(async () => {
                await handleRegenerate();
              })
            }
          >
            {regenerating ? "Regenerating..." : "Regenerate with feedback"}
          </Button>
        </div>
      </form>
    </div>
  );
}

