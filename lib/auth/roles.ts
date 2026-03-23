import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export type UserWithRoles = {
  user: any;
  isGlobalAdmin: boolean;
  brandRoles: Record<string, string>; // brandId -> role
};

export async function getCurrentUserWithRoles(): Promise<UserWithRoles> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      user: null,
      isGlobalAdmin: false,
      brandRoles: {},
    };
  }

  // Check if user is global admin
  const { data: globalAdminRow } = await supabase
    .from("global_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  // Get brand memberships
  const { data: memberships } = await supabase
    .from("brand_members")
    .select("brand_id, role")
    .eq("user_id", user.id);

  const brandRoles: Record<string, string> = {};
  (memberships ?? []).forEach((m) => {
    brandRoles[m.brand_id] = m.role;
  });

  return {
    user,
    isGlobalAdmin: !!globalAdminRow,
    brandRoles,
  };
}

export async function assertGlobalAdmin() {
  const { user, isGlobalAdmin } = await getCurrentUserWithRoles();
  if (!user || !isGlobalAdmin) {
    redirect("/login");
  }
}
