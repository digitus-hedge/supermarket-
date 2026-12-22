import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function Pagination({ page, pageSize, total, params, path }: {
  page: number; pageSize: number; total: number; params: Record<string, string | undefined>; path: string;
}) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  const href = (p: number) => {
    const query = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1] && e[0] !== "page"));
    if (p > 1) query.set("page", String(p));
    return `${path}${query.size ? `?${query}` : ""}`;
  };
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 pt-6 text-sm">
      {page > 1 ? <Button asChild variant="outline" size="sm"><Link href={href(page - 1)}><ChevronLeft />Previous</Link></Button> : <span />}
      <span className="text-muted">Page {page} of {pages}</span>
      {page < pages ? <Button asChild variant="outline" size="sm"><Link href={href(page + 1)}>Next<ChevronRight /></Link></Button> : <span />}
    </nav>
  );
}
