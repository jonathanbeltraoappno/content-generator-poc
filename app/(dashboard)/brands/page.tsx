import { createClient } from "@/lib/supabase/server";
import { createBrandAction } from "./actions";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default async function BrandsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const { error: errorMessage, success: successMessage } = await searchParams;
  
  const supabase = await createClient();
  const { data: brands } = await supabase
    .from("brands")
    .select("id, name, description, target_audience, brand_tone, key_categories, created_at")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Brands</h1>
        <p className="text-muted-foreground mt-1">
          Configure brands and their marketing context to drive content generation.
        </p>
      </div>

      {errorMessage && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="rounded-md bg-green-500/10 p-3 text-sm text-green-800 dark:text-green-200">
          Brand created successfully!
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Your brands</CardTitle>
            <CardDescription>
              Brands you have access to as admin, creator, or reviewer.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {(!brands || brands.length === 0) ? (
              <p className="text-sm text-muted-foreground">
                No brands yet. Create your first brand using the form.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {brands.map((b) => (
                  <Card key={b.id} className="variant-card-hover">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">{b.name}</CardTitle>
                      {b.description && (
                        <div className="text-sm text-muted-foreground line-clamp-2">
                          {b.description}
                        </div>
                      )}
                    </CardHeader>
                    <CardContent className="pt-0 space-y-1 text-xs">
                      {b.target_audience && (
                        <p className="text-muted-foreground">
                          Target: {b.target_audience}
                        </p>
                      )}
                      {b.brand_tone && (
                        <p className="text-muted-foreground">
                          Tone: {b.brand_tone}
                        </p>
                      )}
                      {b.key_categories && b.key_categories.length > 0 && (
                        <p className="text-muted-foreground">
                          Categories: {b.key_categories.join(", ")}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Create brand</CardTitle>
            <CardDescription>
              Define brand context used in prompts and review.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={createBrandAction} className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium" htmlFor="name">
                  Name
                </label>
                <Input id="name" name="name" required placeholder="Brand name" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium" htmlFor="description">
                  Description
                </label>
                <Textarea
                  id="description"
                  name="description"
                  rows={3}
                  placeholder="Short description of the brand, positioning, key messages..."
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium" htmlFor="target_audience">
                  Target audience
                </label>
                <Input
                  id="target_audience"
                  name="target_audience"
                  placeholder="e.g. HCPs in cardiology, patients with IBD..."
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium" htmlFor="brand_tone">
                  Brand tone
                </label>
                <Input
                  id="brand_tone"
                  name="brand_tone"
                  placeholder="e.g. professional, compassionate, authoritative..."
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium" htmlFor="key_categories">
                  Key categories (comma-separated)
                </label>
                <Input
                  id="key_categories"
                  name="key_categories"
                  placeholder="e.g. IBD, Crohn's disease, Velsipity"
                />
              </div>
              <Button type="submit" className="w-full mt-2">
                Save brand
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

