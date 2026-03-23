import { createClient } from "@/lib/supabase/server";
import { LibraryClient } from "./library-client";

export default async function LibraryPage() {
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("approved_content")
    .select("id, title, body, brand_id, campaign, created_at")
    .order("updated_at", { ascending: false });

  return <LibraryClient items={items ?? []} />;
}
