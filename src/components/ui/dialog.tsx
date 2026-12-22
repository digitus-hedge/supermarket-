"use client";
import { X } from "lucide-react";
import { AlertDialog as Alert, Dialog as Base } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

const overlay = "fixed inset-0 z-50 animate-fade bg-forest-deep/45 backdrop-blur-[2px]";
const panel =
  "fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 animate-pop overflow-y-auto rounded-2xl bg-white p-6 shadow-lift";

export const Dialog = Base.Root;
export const DialogTrigger = Base.Trigger;
export const DialogClose = Base.Close;

export function DialogContent({ title, description, className, children }: {
  title: string; description?: string; className?: string; children: React.ReactNode;
}) {
  return (
    <Base.Portal>
      <Base.Overlay className={overlay} />
      <Base.Content className={cn(panel, className)} {...(description ? {} : { "aria-describedby": undefined })}>
        <Base.Title className="pr-10 text-xl font-bold">{title}</Base.Title>
        {description && <Base.Description className="mt-1.5 text-sm text-muted">{description}</Base.Description>}
        <div className="mt-5">{children}</div>
        <Base.Close asChild>
          <Button variant="ghost" size="icon" className="absolute top-4 right-4" aria-label="Close"><X /></Button>
        </Base.Close>
      </Base.Content>
    </Base.Portal>
  );
}

/** Side panel for navigation on small screens. */
export function SheetContent({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Base.Portal>
      <Base.Overlay className={overlay} />
      <Base.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] animate-slide-in flex-col bg-forest text-white shadow-lift">
        <Base.Title className="sr-only">{title}</Base.Title>
        {children}
        <Base.Close className="absolute top-4 right-3 rounded-lg p-2.5 text-white/80 hover:bg-white/10" aria-label="Close menu"><X className="size-5" /></Base.Close>
      </Base.Content>
    </Base.Portal>
  );
}

/** Asks before doing something. Stays open with the button busy until `onConfirm` settles. */
export function ConfirmDialog({ trigger, title, description, confirmLabel, tone = "danger", onConfirm }: {
  trigger: React.ReactNode; title: string; description: string; confirmLabel: string;
  tone?: "danger" | "primary"; onConfirm: () => Promise<unknown>;
}) {
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  async function confirm() {
    setBusy(true);
    try { await onConfirm(); setOpen(false); } finally { setBusy(false); }
  }
  return (
    <Alert.Root open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <Alert.Trigger asChild>{trigger}</Alert.Trigger>
      <Alert.Portal>
        <Alert.Overlay className={overlay} />
        <Alert.Content className={cn(panel, "max-w-md")}>
          <Alert.Title className="text-lg font-bold">{title}</Alert.Title>
          <Alert.Description className="mt-2 text-sm leading-relaxed text-muted">{description}</Alert.Description>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Alert.Cancel asChild><Button variant="outline" disabled={busy}>Cancel</Button></Alert.Cancel>
            <Button variant={tone} loading={busy} onClick={confirm}>{confirmLabel}</Button>
          </div>
        </Alert.Content>
      </Alert.Portal>
    </Alert.Root>
  );
}
