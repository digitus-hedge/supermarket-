import { PauseCircle } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";
import { Notice } from "@/components/ui/misc";
import { requireTenant } from "@/lib/auth";

export default async function SupermarketLayout({ children }: { children: React.ReactNode }) {
  const { store, name, email } = await requireTenant();
  return (
    <DashboardShell portal="tenant" name={store.name} subtitle={name ?? email} locked={store.status === "suspended"}>
      {store.status === "suspended" && (
        <div className="mb-6"><Notice tone="red" icon={PauseCircle} title="Your store is suspended">Your offers are hidden from shoppers, and you can&apos;t change offers or export posters. Your data is safe. Contact KadaPulse support to reactivate.</Notice></div>
      )}
      {children}
    </DashboardShell>
  );
}
