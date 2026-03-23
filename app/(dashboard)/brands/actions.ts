"use server";

import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function createBrandAction(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const name = (formData.get("name") as string | null)?.trim();
  const description = (formData.get("description") as string | null)?.trim() || null;
  const target_audience =
    (formData.get("target_audience") as string | null)?.trim() || null;
  const brand_tone =
    (formData.get("brand_tone") as string | null)?.trim() || null;
  const key_categories_raw =
    (formData.get("key_categories") as string | null)?.trim() || "";

  if (!name) {
    redirect("/brands?error=" + encodeURIComponent("Brand name is required"));
  }

  const key_categories = key_categories_raw
    ? key_categories_raw
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean)
    : [];

  const { data: brand, error: brandError } = await supabase
    .from("brands")
    .insert({
      name,
      description,
      target_audience,
      brand_tone,
      key_categories,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (brandError) {
    console.error("Error creating brand:", brandError);
    redirect("/brands?error=" + encodeURIComponent(brandError.message));
  }

  if (brand) {
    // Usar service_role para adicionar o primeiro membro (bypass RLS)
    const serviceClient = createServiceClient();
    const { error: memberError } = await serviceClient
      .from("brand_members")
      .insert({
        brand_id: brand.id,
        user_id: user.id,
        role: "admin",
      });

    if (memberError) {
      console.error("Error creating brand member:", memberError);
      redirect("/brands?error=" + encodeURIComponent("Brand created but failed to add you as admin: " + memberError.message));
    }
  }

  revalidatePath("/brands");
  redirect("/brands?success=brand_created");
}

export async function addBrandMemberAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const brandId = formData.get("brandId") as string | null;
  const memberUserId = formData.get("memberUserId") as string | null;
  const role = (formData.get("role") as string | null) ?? "reviewer";

  if (!brandId || !memberUserId) {
    redirect(`/brands/${brandId ?? ""}`);
  }

  // Verificar se o usuário é criador da brand
  const { data: brand } = await supabase
    .from("brands")
    .select("created_by")
    .eq("id", brandId)
    .single();

  if (!brand || brand.created_by !== user.id) {
    redirect(`/brands/${brandId}?error=unauthorized`);
  }

  // Usar service_role para adicionar membro (bypass RLS)
  const serviceClient = createServiceClient();
  await serviceClient.from("brand_members").upsert(
    {
      brand_id: brandId,
      user_id: memberUserId,
      role,
    },
    { onConflict: "brand_id,user_id" },
  );

  redirect(`/brands/${brandId}`);
}

export async function removeBrandMemberAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const brandId = formData.get("brandId") as string | null;
  const memberId = formData.get("memberId") as string | null;

  if (!brandId || !memberId) {
    redirect(`/brands/${brandId ?? ""}`);
  }

  // Verificar se o usuário é criador da brand
  const { data: brand } = await supabase
    .from("brands")
    .select("created_by")
    .eq("id", brandId)
    .single();

  if (!brand || brand.created_by !== user.id) {
    redirect(`/brands/${brandId}?error=unauthorized`);
  }

  // Usar service_role para remover membro (bypass RLS)
  const serviceClient = createServiceClient();
  await serviceClient
    .from("brand_members")
    .delete()
    .eq("id", memberId);

  redirect(`/brands/${brandId}`);
}


