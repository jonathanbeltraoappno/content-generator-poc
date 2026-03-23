import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
  const checks: { name: string; status: "ok" | "error"; message?: string }[] = [];

  // Supabase
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.getSession();
    if (error) {
      checks.push({ name: "supabase", status: "error", message: error.message });
    } else {
      checks.push({ name: "supabase", status: "ok" });
    }
  } catch (err) {
    checks.push({
      name: "supabase",
      status: "error",
      message: err instanceof Error ? err.message : "Connection failed",
    });
  }

  // n8n base webhook URL
  const baseUrl = process.env.N8N_BASE_WEBHOOK_URL;
  if (!baseUrl || baseUrl.trim() === "") {
    checks.push({
      name: "n8n",
      status: "error",
      message: "N8N_BASE_WEBHOOK_URL is not set. Add it to .env.local.",
    });
  } else {
    checks.push({
      name: "n8n",
      status: "ok",
      message: "Base webhook URL configured. Ensure the n8n workflows are active.",
    });
  }

  const allOk = checks.every((c) => c.status === "ok");
  return NextResponse.json(
    { ok: allOk, checks },
    { status: allOk ? 200 : 503 }
  );
}
