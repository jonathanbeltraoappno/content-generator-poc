"use client";

import Link from "next/link";
import { useBrand } from "@/components/brand-context";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type ApprovedContent = {
  id: string;
  title: string;
  body: string | null;
  brand_id: string | null;
  campaign: string | null;
  created_at: string;
};

type LibraryClientProps = {
  items: ApprovedContent[];
};

export function LibraryClient({ items }: LibraryClientProps) {
  const { activeBrandId } = useBrand();

  const filteredItems = activeBrandId
    ? items.filter((item) => item.brand_id === activeBrandId)
    : items; // Mostrar todos se não houver brand selecionada

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Approved Content Library</h1>
        <Button asChild>
          <Link href="/library/new">Add content</Link>
        </Button>
      </div>
      {!filteredItems.length ? (
        <p className="text-muted-foreground mt-4">
          No approved content yet for this brand. Add your first piece.
        </p>
      ) : (
        <Table className="mt-6">
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Campaign</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredItems.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <Link
                    href={`/library/${row.id}/edit`}
                    className="font-medium text-primary hover:underline"
                  >
                    {row.title}
                  </Link>
                </TableCell>
                <TableCell>{row.campaign ?? "—"}</TableCell>
                <TableCell className="text-right">
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/library/${row.id}/edit`}>Edit</Link>
                  </Button>
                  <DeleteButton contentId={row.id} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

function DeleteButton({ contentId }: { contentId: string }) {
  return (
    <form
      action={`/api/library/${contentId}/delete`}
      method="post"
      className="inline-block ml-2"
    >
      <Button type="submit" variant="destructive" size="sm">
        Delete
      </Button>
    </form>
  );
}
