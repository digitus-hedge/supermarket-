import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PasswordForm } from "@/components/dashboard/password-form";
import { Logo } from "@/components/shared/logo";
import { Card } from "@/components/ui/misc";
import { getViewer, homeFor } from "@/lib/auth";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function UpdatePasswordPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?error=link");
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-12">
      <div className="w-full max-w-sm">
        <Logo />
        <Card className="mt-6 p-6">
          <h1 className="text-2xl font-bold">Choose a new password</h1>
          <p className="mt-1 mb-6 text-sm text-muted">For {viewer.email}</p>
          <PasswordForm redirectTo={homeFor(viewer) ?? "/login"} />
        </Card>
      </div>
    </main>
  );
}
