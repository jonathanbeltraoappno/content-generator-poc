import { createClient } from "@/lib/supabase/server";
import { addBrandMemberAction, removeBrandMemberAction } from "../actions";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type BrandPageProps = {
  params: Promise<{ id: string }>;
};

export default async function BrandPage({ params }: BrandPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: brand } = await supabase
    .from("brands")
    .select("id, name, description, target_audience, brand_tone, key_categories, created_at")
    .eq("id", id)
    .single();

  const { data: members } = await supabase
    .from("brand_members")
    .select("id, user_id, role, created_at")
    .eq("brand_id", id)
    .order("created_at", { ascending: true });

  if (!brand) {
    return (
      <p className="text-sm text-muted-foreground">
        Brand not found or you do not have access.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{brand.name}</h1>
        <p className="text-muted-foreground mt-1">
          Brand settings and member management.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Brand details</CardTitle>
            <CardDescription>
              Context used to guide content generation and review.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {brand.description && (
              <p>
                <span className="font-medium">Description: </span>
                <span className="text-muted-foreground">
                  {brand.description}
                </span>
              </p>
            )}
            {brand.target_audience && (
              <p>
                <span className="font-medium">Target audience: </span>
                <span className="text-muted-foreground">
                  {brand.target_audience}
                </span>
              </p>
            )}
            {brand.brand_tone && (
              <p>
                <span className="font-medium">Tone: </span>
                <span className="text-muted-foreground">
                  {brand.brand_tone}
                </span>
              </p>
            )}
            {brand.key_categories && brand.key_categories.length > 0 && (
              <p>
                <span className="font-medium">Categories: </span>
                <span className="text-muted-foreground">
                  {brand.key_categories.join(", ")}
                </span>
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Members</CardTitle>
            <CardDescription>
              Manage which users can create, review, and administer this brand.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                Existing members (using Supabase user IDs):
              </p>
              {(!members || members.length === 0) ? (
                <p className="text-xs text-muted-foreground">
                  No members yet. Add the first member below.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {members.map((m) => (
                    <li
                      key={m.id}
                      className="flex items-center justify-between gap-2 rounded-md border px-2 py-1"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-mono text-[11px] truncate">
                          {m.user_id}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Role: {m.role}
                        </p>
                      </div>
                      <form action={removeBrandMemberAction}>
                        <input type="hidden" name="brandId" value={brand.id} />
                        <input type="hidden" name="memberId" value={m.id} />
                        <Button
                          type="submit"
                          size="sm"
                          variant="ghost"
                          className="text-[11px] px-2"
                        >
                          Remove
                        </Button>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t pt-3 mt-2 space-y-2">
              <p className="text-xs font-medium">Add / update member</p>
              <p className="text-[11px] text-muted-foreground">
                For now, use the Supabase user ID. If the member already exists
                for this brand, the role will be updated.
              </p>
              <form action={addBrandMemberAction} className="space-y-2">
                <input type="hidden" name="brandId" value={brand.id} />
                <div className="space-y-1.5">
                  <label
                    className="text-[11px] font-medium"
                    htmlFor="memberUserId"
                  >
                    User ID
                  </label>
                  <Input
                    id="memberUserId"
                    name="memberUserId"
                    placeholder="Supabase auth user id"
                    className="h-8 text-[12px]"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium" htmlFor="role">
                    Role
                  </label>
                  <select
                    id="role"
                    name="role"
                    className="h-8 w-full rounded-md border bg-background px-2 text-[12px]"
                    defaultValue="reviewer"
                  >
                    <option value="admin">Admin</option>
                    <option value="creator">Creator</option>
                    <option value="reviewer">Reviewer</option>
                  </select>
                </div>
                <Button type="submit" size="sm" className="w-full mt-1">
                  Save member
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

