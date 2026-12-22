import type { Metadata } from "next";
import { AreaManager } from "@/components/admin/area-manager";
import { PageHeader } from "@/components/dashboard/parts";
import { requireAdmin } from "@/lib/auth";
import { getLocationTree } from "@/lib/queries/locations";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Areas" };

export default async function AreasPage() {
  await requireAdmin();
  const supabase = await createClient();
  const [tree, { data, error }] = await Promise.all([getLocationTree(), supabase.from("areas").select("id, stores(count)")]);
  if (error) throw new Error(error.message);
  const storeCounts = Object.fromEntries(data.map((a) => [a.id, a.stores[0]?.count ?? 0]));
  return (
    <>
      <PageHeader title="Areas" description="The places shoppers can choose, from state down to area." />
      <AreaManager tree={tree} storeCounts={storeCounts} />
    </>
  );
}
