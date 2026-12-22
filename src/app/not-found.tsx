import { SearchX } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";

export default function NotFound() {
  return (
    <main className="grid flex-1 place-content-center justify-items-center p-6">
      <Link href="/"><Logo /></Link>
      <EmptyState icon={SearchX} title="We couldn't find that page" action={<Button asChild><Link href="/">Go to the homepage</Link></Button>}>The link may be old, or the page may have moved.</EmptyState>
    </main>
  );
}
