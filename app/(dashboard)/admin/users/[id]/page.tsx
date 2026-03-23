import { createClient } from "@/lib/supabase/server";
import { assertGlobalAdmin } from "@/lib/auth/roles";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { setGlobalAdminAction, setBrandRoleAction, removeBrandRoleAction } from "../actions";

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await assertGlobalAdmin();

  const { id: userId } = await params;
  const supabase = await createClient();

  const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(userId);

  if (authError || !authUser.user) {
    notFound();
  }

  const user = authUser.user;

  const { data: globalAdminRow } = await supabase
    .from("global_admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  const isGlobalAdmin = !!globalAdminRow;

  const { data: memberships } = await supabase
    .from("brand_members")
    .select("id, brand_id, role, brands(name)")
    .eq("user_id", userId);

  const { data: brands } = await supabase.from("brands").select("id, name");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Manage User: {user.email}</h1>
        <p className="text-muted-foreground">ID: {user.id}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Global Admin</CardTitle>
          <CardDescription>
            Global admins have full access to the system, including user management.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={setGlobalAdminAction} className="space-y-4">
            <input type="hidden" name="user_id" value={userId} />
            <input type="hidden" name="enabled" value={isGlobalAdmin ? "false" : "true"} />
            <p className="text-sm">
              Current status:{" "}
              <span className={isGlobalAdmin ? "font-bold text-primary" : "text-muted-foreground"}>
                {isGlobalAdmin ? "Global Admin" : "Not Global Admin"}
              </span>
            </p>
            <Button type="submit" variant={isGlobalAdmin ? "destructive" : "default"}>
              {isGlobalAdmin ? "Remove Global Admin" : "Make Global Admin"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Brand Memberships</CardTitle>
          <CardDescription>
            Assign this user to brands with specific roles (admin or editor).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            {memberships && memberships.length > 0 ? (
              memberships.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between p-3 border rounded"
                >
                  <div>
                    <div className="font-medium">{m.brands?.name || m.brand_id}</div>
                    <div className="text-sm text-muted-foreground">Role: {m.role}</div>
                  </div>
                  <form action={removeBrandRoleAction}>
                    <input type="hidden" name="membership_id" value={m.id} />
                    <input type="hidden" name="user_id" value={userId} />
                    <Button type="submit" variant="destructive" size="sm">
                      Remove
                    </Button>
                  </form>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No brand memberships yet.</p>
            )}
          </div>

          <hr />

          <form action={setBrandRoleAction} className="space-y-4">
            <input type="hidden" name="user_id" value={userId} />
            <div>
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
            <div>
              <Label htmlFor="role">Role</Label>
              <Select name="role" defaultValue="editor">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="editor">Editor</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit">Add/Update Brand Role</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
