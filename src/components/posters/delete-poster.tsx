"use client";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deletePoster } from "@/actions/tenant";
import { attempt } from "@/components/shared/submit";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";

export function DeletePoster({ id, headline }: { id: string; headline: string }) {
  return (
    <ConfirmDialog trigger={<Button variant="dangerGhost" size="icon" className="ml-auto" aria-label={`Delete poster ${headline}`}><Trash2 /></Button>}
      title="Delete this poster?" description="The saved file is removed from your library. Copies you've already downloaded aren't affected." confirmLabel="Delete poster"
      onConfirm={async () => { if ((await attempt(() => deletePoster(id))).ok) toast.success("Poster deleted"); }} />
  );
}
