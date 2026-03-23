"use client";

import { cn } from "@/lib/utils";

type DiffViewerProps = {
  oldText: string;
  newText: string;
  className?: string;
};

type DiffPart = {
  value: string;
  added?: boolean;
  removed?: boolean;
};

function diffWordsSimple(oldText: string, newText: string): DiffPart[] {
  const oldWords = oldText.split(/(\s+)/); // keep spaces
  const newWords = newText.split(/(\s+)/);

  const maxLen = Math.max(oldWords.length, newWords.length);
  const parts: DiffPart[] = [];

  for (let i = 0; i < maxLen; i++) {
    const ow = oldWords[i] ?? "";
    const nw = newWords[i] ?? "";

    if (!ow && nw) {
      parts.push({ value: nw, added: true });
    } else if (ow && !nw) {
      parts.push({ value: ow, removed: true });
    } else if (ow === nw) {
      parts.push({ value: nw });
    } else {
      if (ow) parts.push({ value: ow, removed: true });
      if (nw) parts.push({ value: nw, added: true });
    }
  }

  return parts;
}

export function DiffViewer({ oldText, newText, className }: DiffViewerProps) {
  const hasContent = (oldText && oldText.trim()) || (newText && newText.trim());

  if (!hasContent) {
    return (
      <p className={cn("text-sm text-muted-foreground", className)}>
        Sem conteúdo para comparar.
      </p>
    );
  }

  const diff = diffWordsSimple(oldText || "", newText || "");

  return (
    <div
      className={cn(
        "font-mono text-xs leading-relaxed whitespace-pre-wrap bg-muted/50 rounded-md p-3 overflow-auto max-h-[60vh]",
        className,
      )}
    >
      {diff.map((part, index) => {
        const classes = cn({
          "diff-added": part.added,
          "diff-removed": part.removed,
        });

        return (
          <span key={index} className={classes}>
            {part.value}
          </span>
        );
      })}
    </div>
  );
}

