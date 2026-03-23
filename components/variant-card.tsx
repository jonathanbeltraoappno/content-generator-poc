"use client";

import Link from "next/link";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  FeedbackBadge,
  ScoreProgress,
  VersionCounter,
  ReviewerAvatar,
} from "@/components/visual-elements";
import { StatusBadge } from "@/app/(dashboard)/review/status-badge";
import { cn } from "@/lib/utils";
import {
  GitCompare,
  ChevronRight,
} from "lucide-react";

export type VariantCardVersion = {
  id: string;
  version: number;
  generated_text: string;
  status: string;
  created_at: string;
  last_review_feedback?: string | null;
  last_review_score?: number | null;
  last_reviewed_by?: string | null;
};

export type VariantCardReviewEvent = {
  id: string;
  action: string;
  feedback: string | null;
  score: number | null;
  created_at: string;
  reviewer_id: string;
  version_number?: number | null;
};

type VariantCardProps = {
  id: string;
  sourceTitle: string;
  approvedContentId: string;
  channel: string;
  audience: string;
  tone: string;
  status: string;
  currentVersion: number;
  totalVersions: number;
  latestFeedback?: string | null;
  latestScore?: number | null;
  createdAt: string;
  versions: VariantCardVersion[];
  reviewEvents: VariantCardReviewEvent[];
  selected: boolean;
  onSelect: (id: string) => void;
  onCompare: (versionIds: string[]) => void;
};

export function VariantCard({
  id,
  sourceTitle,
  approvedContentId,
  channel,
  audience,
  tone,
  status,
  currentVersion,
  totalVersions,
  latestFeedback,
  latestScore,
  createdAt,
  versions,
  reviewEvents,
  selected,
  onSelect,
  onCompare,
}: VariantCardProps) {
  const handleCompareLatest = () => {
    if (versions.length < 2) return;
    const [latest, previous] = versions;
    onCompare([previous.id, latest.id]);
  };

  const formattedDate = new Date(createdAt).toLocaleDateString();

  return (
    <Card className="variant-card-hover flex flex-col h-full">
      <CardHeader className="pb-3 flex flex-row items-start gap-3">
        <button
          type="button"
          onClick={() => onSelect(id)}
          className={cn(
            "mt-1 h-4 w-4 rounded border flex items-center justify-center",
            selected && "bg-primary border-primary",
          )}
        >
          {selected && (
            <span className="bg-background rounded-full h-2 w-2" />
          )}
        </button>

        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm line-clamp-2">
              <Link
                href={`/library/${approvedContentId}/edit`}
                className="hover:underline"
              >
                {sourceTitle}
              </Link>
            </CardTitle>
          </div>

          <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
            <Badge variant="outline" className="px-1.5 py-0.5 text-[10px]">
              {channel}
            </Badge>
            <Badge variant="outline" className="px-1.5 py-0.5 text-[10px]">
              {audience}
            </Badge>
            <Badge variant="outline" className="px-1.5 py-0.5 text-[10px]">
              {tone}
            </Badge>
            <span className="mx-1 text-muted-foreground">•</span>
            <span className="text-[11px] text-muted-foreground">
              {formattedDate}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <StatusBadge status={status} />
            <VersionCounter
              version={currentVersion}
              totalVersions={totalVersions}
            />
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col gap-3 pt-0">
        {/* Mini preview from latest version */}
        {versions[0] && (
          <div className="rounded-md bg-muted/60 px-3 py-2">
            <p className="text-xs text-muted-foreground mb-1">
              Versão atual (v{versions[0].version})
            </p>
            <p className="text-sm line-clamp-3">
              {versions[0].generated_text || "Sem conteúdo"}
            </p>
          </div>
        )}

        <ScoreProgress score={latestScore ?? versions[0]?.last_review_score} />

        <div className="flex flex-wrap gap-2">
          <FeedbackBadge feedback={latestFeedback ?? versions[0]?.last_review_feedback} />
        </div>

        {/* Versions accordion */}
        <Accordion type="single" collapsible className="mt-1">
          <AccordionItem value="versions">
            <AccordionTrigger className="text-xs py-2">
              Histórico de versões ({versions.length})
            </AccordionTrigger>
            <AccordionContent className="space-y-2">
              {versions.map((v, idx) => {
                const eventsForVersion = reviewEvents.filter(
                  (e) => e.version_number === v.version,
                );
                const created = new Date(v.created_at).toLocaleString();
                const isLatest = idx === 0;
                return (
                  <div
                    key={v.id}
                    className={cn(
                      "rounded-md border bg-background/60 p-2 space-y-1",
                      isLatest && "border-primary/40",
                    )}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={isLatest ? "default" : "outline"}
                          className="h-5 px-1.5 text-[11px]"
                        >
                          v{v.version}
                          {isLatest && (
                            <span className="ml-1 text-[9px] uppercase tracking-wide opacity-80">
                              atual
                            </span>
                          )}
                        </Badge>
                        <StatusBadge status={v.status} />
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {created}
                      </span>
                    </div>

                    {v.last_review_feedback && (
                      <p className="text-[11px] text-muted-foreground line-clamp-2">
                        {v.last_review_feedback}
                      </p>
                    )}

                    <div className="flex items-center justify-between mt-1">
                      <div className="flex items-center gap-1.5">
                        {eventsForVersion.length > 0 && (
                          <ReviewerAvatar
                            name={eventsForVersion[0].reviewer_id}
                            className="h-5 w-5"
                          />
                        )}
                        {v.last_review_score != null && (
                          <span className="text-[11px] text-muted-foreground">
                            Score {v.last_review_score}/5
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6"
                        asChild
                        >
                        <Link href={`/review/${v.id}`}>
                          <ChevronRight className="w-3 h-3" />
                        </Link>
                        </Button>
                        {versions.length > 1 && isLatest && (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6"
                            onClick={handleCompareLatest}
                            title="Comparar com versão anterior"
                          >
                            <GitCompare className="w-3 h-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>

      <CardFooter className="pt-2 flex justify-between gap-2">
        <Button type="button" variant="outline" size="sm" asChild>
          <Link href={`/review/${versions[0]?.id || id}`}>Ver detalhes</Link>
        </Button>
        {versions.length > 1 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1"
            onClick={handleCompareLatest}
          >
            <GitCompare className="w-3 h-3" />
            <span className="text-xs">Comparar</span>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}

