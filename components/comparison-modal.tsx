"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DiffViewer } from "@/components/diff-viewer";
import { useState } from "react";
import { cn } from "@/lib/utils";

type VersionMeta = {
  id: string;
  label: string;
  version: number;
  created_at: string;
};

type ComparisonModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leftText: string;
  rightText: string;
  leftMeta: VersionMeta;
  rightMeta: VersionMeta;
};

export function ComparisonModal({
  open,
  onOpenChange,
  leftText,
  rightText,
  leftMeta,
  rightMeta,
}: ComparisonModalProps) {
  const [mode, setMode] = useState<"side-by-side" | "diff">("diff");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl h-[80vh] flex flex-col">
        <DialogHeader className="space-y-2">
          <DialogTitle>Comparar versões</DialogTitle>
          <DialogDescription className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="font-medium">
                v{leftMeta.version} ({leftMeta.label})
              </span>
              <span className="text-muted-foreground">→</span>
              <span className="font-medium">
                v{rightMeta.version} ({rightMeta.label})
              </span>
            </div>
            <div className="inline-flex items-center gap-1 rounded-full border bg-muted px-1 py-0.5">
              <Button
                type="button"
                size="sm"
                variant={mode === "diff" ? "default" : "ghost"}
                className={cn(
                  "h-7 rounded-full text-xs px-3",
                  mode === "diff" && "shadow-sm",
                )}
                onClick={() => setMode("diff")}
              >
                Diff
              </Button>
              <Button
                type="button"
                size="sm"
                variant={mode === "side-by-side" ? "default" : "ghost"}
                className={cn(
                  "h-7 rounded-full text-xs px-3",
                  mode === "side-by-side" && "shadow-sm",
                )}
                onClick={() => setMode("side-by-side")}
              >
                Side-by-side
              </Button>
            </div>
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden mt-2">
          {mode === "diff" ? (
            <DiffViewer oldText={leftText} newText={rightText} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
              <div className="flex flex-col h-full">
                <p className="text-xs text-muted-foreground mb-1">
                  v{leftMeta.version} •{" "}
                  {new Date(leftMeta.created_at).toLocaleString()}
                </p>
                <div className="flex-1 overflow-auto rounded-md bg-muted/50 p-3 text-xs font-mono whitespace-pre-wrap leading-relaxed">
                  {leftText || "Sem conteúdo."}
                </div>
              </div>
              <div className="flex flex-col h-full">
                <p className="text-xs text-muted-foreground mb-1">
                  v{rightMeta.version} •{" "}
                  {new Date(rightMeta.created_at).toLocaleString()}
                </p>
                <div className="flex-1 overflow-auto rounded-md bg-muted/50 p-3 text-xs font-mono whitespace-pre-wrap leading-relaxed">
                  {rightText || "Sem conteúdo."}
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

