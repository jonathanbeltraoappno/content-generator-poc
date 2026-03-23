import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createContentAction } from "@/app/(dashboard)/library/actions";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserWithRoles } from "@/lib/auth/roles";

export default async function NewContentPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error: errorMessage } = await searchParams;

  const supabase = await createClient();
  const { brandRoles } = await getCurrentUserWithRoles();

  const brandIds = Object.keys(brandRoles);

  const { data: brands } = await supabase
    .from("brands")
    .select("id, name")
    .in("id", brandIds.length > 0 ? brandIds : ["00000000-0000-0000-0000-000000000000"])
    .order("name");

  return (
    <div>
      <h1 className="text-2xl font-semibold">Add approved content</h1>
      <Card className="mt-6 max-w-2xl">
        <CardHeader>
          <CardTitle>New content</CardTitle>
          <CardDescription>
            Add a piece of approved source content to the library.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {errorMessage && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive mb-4">
              {errorMessage}
            </div>
          )}
          <form action={createContentAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                name="title"
                required
                placeholder="e.g. Q1 campaign headline"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="body">Context</Label>
              <Textarea
                id="body"
                name="body"
                required
                rows={6}
                placeholder="Paste or type the approved copy..."
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="brand_id">Brand</Label>
                <Select name="brand_id" required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Brand" />
                  </SelectTrigger>
                  <SelectContent>
                    {brands?.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="campaign">Campaign (optional)</Label>
                <Input
                  id="campaign"
                  name="campaign"
                  placeholder="Campaign name"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="submit">Save</Button>
              <Button type="button" variant="outline" asChild>
                <Link href="/library">Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
