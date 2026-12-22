import type { Metadata } from "next";
import { StoreForm } from "@/components/admin/store-form";
import { PageHeader } from "@/components/dashboard/parts";
import { Card } from "@/components/ui/misc";
import { requireAdmin } from "@/lib/auth";
import { getLocationTree } from "@/lib/queries/locations";

export const metadata: Metadata = { title: "Register store" };

export default async function NewStorePage() {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Register store" description="The store goes live as soon as it publishes its first offer." />
      <Card className="p-5 sm:p-7"><StoreForm tree={await getLocationTree()} /></Card>
    </div>
  );
}
