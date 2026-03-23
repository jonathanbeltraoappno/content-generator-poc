"use server";

import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { assertGlobalAdmin } from "@/lib/auth/roles";
import { redirect } from "next/navigation";

export async function createUserAction(formData: FormData) {
  await assertGlobalAdmin();

  const email = (formData.get("email") as string)?.trim();
  const password = (formData.get("password") as string)?.trim();
  const isGlobalAdmin = formData.get("global_admin") === "on";
  const brandId = (formData.get("brand_id") as string)?.trim() || null;
  const brandRole = (formData.get("brand_role") as string)?.trim() || "editor";

  if (!email) {
    redirect("/admin/users?error=missing_email");
  }

  const finalPassword = password || crypto.randomUUID();

  // Usar service_role client para criar usuário
  const serviceClient = createServiceClient();
  const { data: newUser, error: createError } = await serviceClient.auth.admin.createUser({
    email,
    password: finalPassword,
    email_confirm: true,
  });

  if (createError || !newUser.user) {
    redirect(`/admin/users?error=${encodeURIComponent(createError?.message || "user_creation_failed")}`);
  }

  const userId = newUser.user.id;

  if (isGlobalAdmin) {
    await serviceClient.from("global_admins").insert({ user_id: userId });
  }

  if (brandId) {
    await serviceClient.from("brand_members").insert({
      brand_id: brandId,
      user_id: userId,
      role: brandRole,
    });
  }

  redirect(`/admin/users?success=user_created&user_id=${userId}&temp_password=${encodeURIComponent(finalPassword)}`);
}

export async function setGlobalAdminAction(formData: FormData) {
  await assertGlobalAdmin();

  const userId = (formData.get("user_id") as string)?.trim();
  const enabled = formData.get("enabled") === "true";

  if (!userId) {
    redirect("/admin/users?error=missing_user_id");
  }

  const serviceClient = createServiceClient();

  if (enabled) {
    await serviceClient.from("global_admins").upsert({ user_id: userId });
  } else {
    await serviceClient.from("global_admins").delete().eq("user_id", userId);
  }

  redirect(`/admin/users/${userId}?success=global_admin_updated`);
}

export async function setBrandRoleAction(formData: FormData) {
  await assertGlobalAdmin();

  const userId = (formData.get("user_id") as string)?.trim();
  const brandId = (formData.get("brand_id") as string)?.trim();
  const role = (formData.get("role") as string)?.trim();

  if (!userId || !brandId || !role) {
    redirect("/admin/users?error=missing_params");
  }

  const serviceClient = createServiceClient();

  await serviceClient
    .from("brand_members")
    .upsert({ brand_id: brandId, user_id: userId, role }, { onConflict: "brand_id,user_id" });

  redirect(`/admin/users/${userId}?success=brand_role_updated`);
}

export async function removeBrandRoleAction(formData: FormData) {
  await assertGlobalAdmin();

  const membershipId = (formData.get("membership_id") as string)?.trim();
  const userId = (formData.get("user_id") as string)?.trim();

  if (!membershipId || !userId) {
    redirect("/admin/users?error=missing_params");
  }

  const serviceClient = createServiceClient();
  await serviceClient.from("brand_members").delete().eq("id", membershipId);

  redirect(`/admin/users/${userId}?success=brand_role_removed`);
}
