import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { AccountCard } from "@/components/dashboard/account-card";
import { PageHeader } from "@/components/dashboard/parts";
import { Card } from "@/components/ui/misc";
import { requireAdmin } from "@/lib/auth";
import { getLocationTree, getSettings } from "@/lib/queries/locations";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const admin = await requireAdmin();
  const [tree, settings] = await Promise.all([getLocationTree(), getSettings()]);
  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Card className="p-5 sm:p-7"><h2 className="mb-5 text-lg font-bold">Platform</h2><SettingsForm tree={tree} settings={settings} /></Card>
        <AccountCard name={admin.name} email={admin.email} />
      </div>
    </>
  );
}
