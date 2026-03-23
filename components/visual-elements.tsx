"use client";

import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  MessageSquare,
  RotateCw,
} from "lucide-react";
import { cn } from "@/lib/utils";

type FeedbackBadgeProps = {
  feedback?: string | null;
};

export function FeedbackBadge({ feedback }: FeedbackBadgeProps) {
  if (!feedback) return null;
  const text = feedback.length > 80 ? `${feedback.slice(0, 77)}…` : feedback;
  return (
    <Badge className="bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30 gap-1">
      <MessageSquare className="w-3 h-3" />
      <span className="truncate max-w-[220px]">{text}</span>
    </Badge>
  );
}

type ScoreProgressProps = {
  score?: number | null;
};

export function ScoreProgress({ score }: ScoreProgressProps) {
  if (score == null || Number.isNaN(score)) return null;
  const value = Math.min(Math.max(score, 0), 5) * 20;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>Quality score</span>
        <span className="font-medium text-foreground">{score}/5</span>
      </div>
      <Progress
        value={value}
        className="h-1.5 bg-muted"
      />
    </div>
  );
}

type VersionCounterProps = {
  version: number;
  totalVersions: number;
};

export function VersionCounter({
  version,
  totalVersions,
}: VersionCounterProps) {
  return (
    <Badge
      variant="outline"
      className="version-badge gap-1 border-dashed"
    >
      <RotateCw className="w-3 h-3" />
      <span className="text-xs">
        v{version}{" "}
        {totalVersions > 1 && (
          <span className="text-muted-foreground">
            ({totalVersions} versões)
          </span>
        )}
      </span>
    </Badge>
  );
}

type ReviewerAvatarProps = {
  name?: string | null;
  imageUrl?: string | null;
  className?: string;
};

export function ReviewerAvatar({
  name,
  imageUrl,
  className,
}: ReviewerAvatarProps) {
  const initials =
    name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "RV";

  return (
    <Avatar className={cn("h-6 w-6 border border-border", className)}>
      {imageUrl && <AvatarImage src={imageUrl} alt={name || "Reviewer"} />}
      <AvatarFallback className="text-[10px] bg-muted">
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}

