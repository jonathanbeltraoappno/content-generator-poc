import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { NavLinks } from "@/components/nav-links";
import { getCurrentUserWithRoles } from "@/lib/auth/roles";
import { BrandProvider, BrandSwitcher } from "@/components/brand-context";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { isGlobalAdmin, brandRoles } = await getCurrentUserWithRoles();

  let userBrands = [];

  if (isGlobalAdmin) {
    // Global admins veem TODAS as brands
    const serviceClient = createServiceClient();
    const { data: allBrands } = await serviceClient
      .from("brands")
      .select("id, name")
      .order("name");
    userBrands = allBrands ?? [];
  } else {
    // Usuários normais veem apenas suas brands
    const brandIds = Object.keys(brandRoles);
    const { data: brands } = await supabase
      .from("brands")
      .select("id, name")
      .in("id", brandIds.length > 0 ? brandIds : ["00000000-0000-0000-0000-000000000000"])
      .order("name");
    userBrands = brands ?? [];
  }

  return (
    <BrandProvider brands={userBrands}>
      <div className="min-h-screen flex flex-col">
        <header className="border-b bg-background">
          <div className="container flex h-14 items-center justify-between">
            <NavLinks isGlobalAdmin={isGlobalAdmin} />
            <div className="flex items-center gap-3">
              {userBrands.length > 0 && <BrandSwitcher />}
              <form action="/api/auth/logout" method="post">
                <Button type="submit" variant="ghost" size="sm">
                  Sign out
                </Button>
              </form>
            </div>
          </div>
        </header>
        <main className="flex-1 container py-6">{children}</main>
      </div>
    </BrandProvider>
  );
}
