"use client";
import { Eye, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { deleteOffer } from "@/actions/tenant";
import { attempt } from "@/components/shared/submit";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { OFFER_TYPE_LABEL, PRODUCT_CATEGORY_LABEL, type ProductCategory } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { OfferCard, type OfferCardData } from "./offer-card";

export function OfferActions({ offer, locked }: { offer: OfferCardData & { description: string | null; starts_at: string; publication_status: string }; locked: boolean }) {
  const details = [
    ["Type", OFFER_TYPE_LABEL[offer.offer_type]],
    ["Category", PRODUCT_CATEGORY_LABEL[offer.product_category as ProductCategory]],
    ["First day", formatDate(offer.starts_at)], ["Last day", formatDate(offer.expires_at)],
    ["Visibility", offer.publication_status === "published" ? "Published" : "Draft"],
  ];
  return (
    <span className="flex justify-end">
      <Dialog>
        <DialogTrigger asChild><Button variant="ghost" size="icon" aria-label={`View ${offer.product_name}`}><Eye /></Button></DialogTrigger>
        <DialogContent title="Offer details" className="max-w-2xl">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-[230px_1fr]">
            <OfferCard preview offer={offer} />
            <div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5 text-sm">{details.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
              {offer.description && <p className="mt-4 border-t border-line pt-4 text-sm leading-relaxed">{offer.description}</p>}
            </div>
          </div>
        </DialogContent>
      </Dialog>
      {!locked && (
        <>
          <Button asChild variant="ghost" size="icon"><Link href={`/supermarket/offers/${offer.id}/edit`} aria-label={`Edit ${offer.product_name}`}><Pencil /></Link></Button>
          <ConfirmDialog trigger={<Button variant="dangerGhost" size="icon" aria-label={`Delete ${offer.product_name}`}><Trash2 /></Button>}
            title={`Delete ${offer.product_name}?`} description="It disappears from the shopper site immediately. This can't be undone." confirmLabel="Delete offer"
            onConfirm={async () => { if ((await attempt(() => deleteOffer(offer.id))).ok) toast.success("Offer deleted"); }} />
        </>
      )}
    </span>
  );
}
