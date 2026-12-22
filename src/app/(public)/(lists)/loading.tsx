// Applies to the list pages only. Offer and store pages render before they
// respond, so one that has ended returns a real 404 status.
import { OfferGridSkeleton } from "@/components/public/grids";
import { Skeleton } from "@/components/ui/misc";

export default function Loading() {
  return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8"><Skeleton className="mb-8 h-10 w-64" /><OfferGridSkeleton /></div>;
}
