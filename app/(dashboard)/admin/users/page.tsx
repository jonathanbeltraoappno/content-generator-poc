import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { assertGlobalAdmin } from "@/lib/auth/roles";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createUserAction } from "./actions";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string; user_id?: string; temp_password?: string }>;
}) {
  await assertGlobalAdmin();

  const { error: errorMessage, success: successMessage, user_id, temp_password } = await searchParams;

  // Usar service_role para listar todos os usuários
  const serviceClient = createServiceClient();
  const { data: usersResponse, error: listError } = await serviceClient.auth.admin.listUsers();

  const supabase = await createClient();

  const userIds = usersResponse?.users.map((u) => u.id) ?? [];

  const { data: globalAdmins } = await supabase
    .from("global_admins")
    .select("user_id")
    .in("user_id", userIds.length > 0 ? userIds : ["00000000-0000-0000-0000-000000000000"]);

  const globalAdminSet = new Set(globalAdmins?.map((g) => g.user_id) ?? []);

  const { data: brands } = await supabase.from("brands").select("id, name");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Admin: Users</h1>
        <p className="text-muted-foreground">
          Manage users, global admins, and brand roles.
        </p>
      </div>

      {errorMessage && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          Error: {errorMessage}
        </div>
      )}

      {successMessage === "user_created" && (
        <div className="rounded-md bg-green-500/10 p-3 text-sm text-green-800 dark:text-green-200 space-y-2">
          <div className="font-medium">✅ User created successfully!</div>
          {user_id && <div className="text-xs">User ID: {user_id}</div>}
          {temp_password && (
            <div className="text-xs font-mono bg-green-900/20 p-2 rounded">
              Temporary Password: {temp_password}
            </div>
          )}
        </div>
      )}

      {listError && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          Failed to load users: {listError.message}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Create New User</CardTitle>
          <CardDescription>
            Add a new user with email and optional password. If password is empty, a random one will be generated.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={createUserAction} className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required />
            </div>
            <div>
              <Label htmlFor="password">Password (optional)</Label>
              <Input id="password" name="password" type="password" />
            </div>
            <div className="flex items-center space-x-2">
              <input type="checkbox" id="global_admin" name="global_admin" className="h-4 w-4" />
              <Label htmlFor="global_admin">Make Global Admin</Label>
            </div>
            <div>
              <Label htmlFor="brand_id">Assign to Brand (optional)</Label>
              <Select name="brand_id">
                <SelectTrigger>
                  <SelectValue placeholder="None - Skip brand assignment" />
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
              <Label htmlFor="brand_role">Brand Role</Label>
              <Select name="brand_role" defaultValue="editor">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="editor">Editor</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit">Create User</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All Users ({usersResponse?.users.length ?? 0})</CardTitle>
          <CardDescription>
            Click on a user to manage their roles and brand memberships.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!usersResponse?.users.length ? (
            <p className="text-sm text-muted-foreground">No users found.</p>
          ) : (
            <div className="space-y-2">
              {usersResponse.users.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between p-3 border rounded hover:bg-muted/50"
                >
                  <div>
                    <div className="font-medium">{u.email}</div>
                    <div className="text-sm text-muted-foreground">ID: {u.id}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {globalAdminSet.has(u.id) && (
                      <span className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded">
                        Global Admin
                      </span>
                    )}
                    <Button variant="outline" size="sm" asChild>
                      <a href={`/admin/users/${u.id}`}>Manage</a>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
