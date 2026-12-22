"use client";
import { toast } from "sonner";
import { setStoreStatus } from "@/actions/admin";
import { attempt } from "@/components/shared/submit";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import type { StoreStatus } from "@/lib/constants";

export function StatusButton({ id, name, status, size }: { id: string; name: string; status: StoreStatus; size?: "sm" | "md" }) {
  const suspend = status === "active";
  return (
    <ConfirmDialog
      trigger={<Button variant={suspend ? "dangerGhost" : "outline"} size={size}>{suspend ? "Suspend" : "Reactivate"}<span className="sr-only"> {name}</span></Button>}
      title={suspend ? `Suspend ${name}?` : `Reactivate ${name}?`}
      description={suspend
        ? "Its offers disappear from the shopper site immediately, and its team can't change offers or export posters. Nothing is deleted, and you can reactivate it at any time."
        : "Its current offers return to the shopper site immediately, and its team can publish and export posters again."}
      confirmLabel={suspend ? "Suspend store" : "Reactivate store"}
      tone={suspend ? "danger" : "primary"}
      onConfirm={async () => {
        const result = await attempt(() => setStoreStatus(id, suspend ? "suspended" : "active"));
        if (result.ok) toast.success(suspend ? `${name} is suspended` : `${name} is active again`);
      }}
    />
  );
}
