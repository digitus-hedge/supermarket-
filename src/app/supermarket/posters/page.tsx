import { Download, Image as ImageIcon, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/parts";
import { TemplateSwatch } from "@/components/posters/builder";
import { DeletePoster } from "@/components/posters/delete-poster";
import { Pagination } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/misc";
import { requireTenant } from "@/lib/auth";
import { OFFER_TYPE_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { FORMATS, TEMPLATES } from "@/lib/posters";
import { pageOf } from "@/lib/search-params";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Posters" };
const PAGE_SIZE = 12;

export default async function PostersPage({ searchParams }: PageProps<"/supermarket/posters">) {
  const { store } = await requireTenant();
  const page = pageOf((await searchParams).page);
  const supabase = await createClient();
  const { data, count, error } = await supabase.from("posters").select("*, poster_offers(count)", { count: "exact" })
    .order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error && error.code !== "PGRST103") throw new Error(error.message);
  const active = store.status === "active";
  // Links are signed as this user and stop working after an hour.
  const posters = await Promise.all((data ?? []).map(async (p) => {
    const name = `${store.slug}-poster-${p.created_at.slice(0, 10)}.${FORMATS[p.format].extension}`;
    const link = active ? await supabase.storage.from("generated-posters").createSignedUrl(p.file_path, 3600, { download: name }) : null;
    return { ...p, url: link?.data?.signedUrl ?? null };
  }));

  return (
    <>
      <PageHeader title="Posters" description="Every poster your team has exported." action={active && <Button asChild><Link href="/supermarket/posters/create"><Plus />Create poster</Link></Button>} />
      {posters.length === 0 ? (
        <Card><EmptyState icon={ImageIcon} title="No posters yet" action={active && <Button asChild><Link href="/supermarket/posters/create">Create your first poster</Link></Button>}>Pick your offers, choose a design and download it in seconds.</EmptyState></Card>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {posters.map((p) => {
            const count = p.poster_offers[0]?.count ?? 0;
            return (
              <li key={p.id}>
                <Card className="flex h-full gap-4 p-4">
                  <TemplateSwatch template={p.template} className="h-32 w-23 shrink-0" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <h2 className="line-clamp-2 font-bold">{p.headline}</h2>
                    <p className="mt-1 text-sm text-muted">{TEMPLATES[p.template].name}, {FORMATS[p.format].label}<br />{OFFER_TYPE_LABEL[p.offer_type]}, {count} {count === 1 ? "product" : "products"}<br />{formatDate(p.created_at)}</p>
                    <div className="mt-auto flex items-center pt-2">
                      {p.url && <Button asChild variant="outline" size="sm"><a href={p.url} download><Download />Download</a></Button>}
                      {active && <DeletePoster id={p.id} headline={p.headline} />}
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={count ?? 0} path="/supermarket/posters" params={{}} />
    </>
  );
}
