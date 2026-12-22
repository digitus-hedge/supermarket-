import { DashboardShell } from "@/components/dashboard/shell";
import { requireAdmin } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return <DashboardShell portal="admin" name={admin.name ?? admin.email} subtitle="Administrator">{children}</DashboardShell>;
}
