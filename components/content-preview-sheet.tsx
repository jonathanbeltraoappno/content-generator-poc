"use client";

import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, XCircle, RefreshCw, Clock } from "lucide-react";

type ContentPreviewSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  text: string;
  channel?: string;
  audience?: string;
  tone?: string;
  sourceTitle?: string;
  variantId?: string;
  status?: string;
  lastFeedback?: string | null;
  lastScore?: number | null;
  reviewHistory?: Array<{
    action: string;
    feedback: string | null;
    score: number | null;
    created_at: string;
    reviewer_id: string;
  }>;
  onReviewSubmit?: (action: "approved" | "rejected", feedback: string, score: number) => Promise<void>;
  onRegenerate?: (feedback: string) => Promise<void>;
};

export function ContentPreviewSheet({
  open,
  onOpenChange,
  text,
  channel,
  audience,
  tone,
  sourceTitle,
  variantId,
  status,
  lastFeedback,
  lastScore,
  reviewHistory,
  onReviewSubmit,
  onRegenerate,
}: ContentPreviewSheetProps) {
  const meta = [channel, audience, tone].filter(Boolean).join(" · ");
  const [feedback, setFeedback] = useState(lastFeedback || "");
  const [score, setScore] = useState<string>(lastScore?.toString() || "3");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);

  const handleReview = async (action: "approved" | "rejected") => {
    if (!onReviewSubmit) return;
    setIsSubmitting(true);
    try {
      await onReviewSubmit(action, feedback, parseInt(score));
      setFeedback("");
      setScore("3");
    } catch (error) {
      console.error("Review error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegenerate = async () => {
    if (!onRegenerate) return;
    setIsRegenerating(true);
    try {
      await onRegenerate(feedback);
      setFeedback("");
    } catch (error) {
      console.error("Regenerate error:", error);
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{sourceTitle ?? "Content Preview"}</SheetTitle>
          {meta && (
            <SheetDescription className="text-left">{meta}</SheetDescription>
          )}
        </SheetHeader>

        <div className="mt-6 pr-6 space-y-6">
          {/* Content Preview */}
          <div>
            <h3 className="text-sm font-medium mb-2">Generated Content</h3>
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed bg-muted/50 rounded-lg p-4 overflow-x-auto">
                {text || "No content."}
              </pre>
            </div>
          </div>

          {/* Review Form (only show if onReviewSubmit provided) */}
          {onReviewSubmit && status === "pending" && (
            <>
              <Separator />
              <div className="space-y-4">
                <h3 className="text-sm font-medium">Review Content</h3>
                
                <div className="space-y-2">
                  <Label htmlFor="feedback">Feedback</Label>
                  <Textarea
                    id="feedback"
                    placeholder="Provide feedback for this content variant..."
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    rows={4}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="score">Quality Score</Label>
                  <Select value={score} onValueChange={setScore}>
                    <SelectTrigger id="score">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 - Poor</SelectItem>
                      <SelectItem value="2">2 - Below Average</SelectItem>
                      <SelectItem value="3">3 - Average</SelectItem>
                      <SelectItem value="4">4 - Good</SelectItem>
                      <SelectItem value="5">5 - Excellent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={() => handleReview("approved")}
                    disabled={isSubmitting}
                    className="flex-1"
                  >
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Approve
                  </Button>
                  <Button
                    onClick={() => handleReview("rejected")}
                    disabled={isSubmitting}
                    variant="destructive"
                    className="flex-1"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject
                  </Button>
                </div>
              </div>
            </>
          )}

          {/* Regeneration (show for rejected or if feedback exists) */}
          {onRegenerate && status === "rejected" && (
            <>
              <Separator />
              <div className="space-y-4">
                <h3 className="text-sm font-medium">Regenerate Content</h3>
                
                {lastFeedback && (
                  <div className="p-3 bg-muted rounded-md">
                    <p className="text-xs text-muted-foreground mb-1">Previous Feedback:</p>
                    <p className="text-sm">{lastFeedback}</p>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="regen-feedback">Additional Feedback (Optional)</Label>
                  <Textarea
                    id="regen-feedback"
                    placeholder="Add more feedback to guide regeneration..."
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    rows={3}
                  />
                </div>

                <Button
                  onClick={handleRegenerate}
                  disabled={isRegenerating}
                  className="w-full"
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${isRegenerating ? "animate-spin" : ""}`} />
                  Regenerate Content
                </Button>
              </div>
            </>
          )}

          {/* Review History */}
          {reviewHistory && reviewHistory.length > 0 && (
            <>
              <Separator />
              <div className="space-y-4">
                <h3 className="text-sm font-medium">Review History</h3>
                <div className="space-y-3">
                  {reviewHistory.map((event, idx) => (
                    <div key={idx} className="flex gap-3 text-sm">
                      <div className="flex-shrink-0 mt-0.5">
                        {event.action === "approved" && (
                          <CheckCircle2 className="w-4 h-4 text-green-600" />
                        )}
                        {event.action === "rejected" && (
                          <XCircle className="w-4 h-4 text-red-600" />
                        )}
                        {event.action === "regenerated" && (
                          <RefreshCw className="w-4 h-4 text-blue-600" />
                        )}
                        {!["approved", "rejected", "regenerated"].includes(event.action) && (
                          <Clock className="w-4 h-4 text-gray-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium capitalize">{event.action}</span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(event.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        {event.feedback && (
                          <p className="text-muted-foreground">{event.feedback}</p>
                        )}
                        {event.score !== null && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Score: {event.score}/5
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
