import { Tag } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";

export default function NotFound() {
  return <EmptyState icon={Tag} title="This one has ended" className="py-24" action={<><Button asChild><Link href="/offers">See live offers</Link></Button><Button asChild variant="outline"><Link href="/stores">Find a store</Link></Button></>}>The offer has finished, or the store is no longer listed.</EmptyState>;
}
