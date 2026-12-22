"use client";
import { Check, Download, ImageOff, Loader2, Tag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { getPosterOffers } from "@/actions/tenant";
import { ProductImage } from "@/components/shared/images";
import { attempt } from "@/components/shared/submit";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Card, EmptyState } from "@/components/ui/misc";
import { OFFER_TYPE_LABEL, OFFER_TYPES, type OfferType, type PosterFormat, type PosterTemplate } from "@/lib/constants";
import { formatPrice, formatValidity } from "@/lib/format";
import { publicImage } from "@/lib/images";
import { DEFAULTS, FORMATS, POSTER_HEIGHT, POSTER_WIDTH, TEMPLATE_KEYS, TEMPLATES } from "@/lib/posters";
import { createClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";
import { posterTextSchema } from "@/lib/validation";
import { renderPoster, saveFile } from "./export";
import { Poster, type PosterOffer } from "./templates";
import { useImageData } from "./use-image-data";

export type BuilderOffer = Omit<PosterOffer, "image"> & { image_path: string | null; offer_type: OfferType; updated_at: string; live: boolean };
type StoreInfo = { id: string; slug: string; name: string; logo_path: string | null; address: string | null; phone: string | null };

function Step({ number, title, note, children }: { number: number; title: string; note?: string; children: React.ReactNode }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex items-baseline gap-3">
        <span className="grid size-7 shrink-0 place-items-center self-center rounded-full bg-forest text-xs font-bold text-lime" aria-hidden>{number}</span>
        <h2 className="text-lg font-bold">{title}</h2>
        {note && <span className="ml-auto text-sm text-muted">{note}</span>}
      </div>
      {children}
    </Card>
  );
}

const subscribeNever = () => () => {};

const choice = "rounded-xl border-2 bg-white text-left transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest-soft";

export function PosterBuilder({ store, offers }: { store: StoreInfo; offers: BuilderOffer[] }) {
  const router = useRouter();
  const firstType = OFFER_TYPES.find((t) => offers.some((o) => o.offer_type === t)) ?? "DAILY";
  // Start with offers that are already running; upcoming ones can be added by hand.
  const pick = (type: OfferType, max: number) => {
    const all = offers.filter((o) => o.offer_type === type);
    const live = all.filter((o) => o.live);
    return (live.length ? live : all).slice(0, max).map((o) => o.id);
  };

  const [type, setType] = useState<OfferType>(firstType);
  const [template, setTemplate] = useState<PosterTemplate>(DEFAULTS[firstType].template);
  const [selected, setSelected] = useState(() => pick(firstType, TEMPLATES[DEFAULTS[firstType].template].max));
  const [headline, setHeadline] = useState(DEFAULTS[firstType].headline);
  const [message, setMessage] = useState(DEFAULTS[firstType].message);
  const [format, setFormat] = useState<PosterFormat>("png");
  const [stage, setStage] = useState<string | null>(null);
  const poster = useRef<HTMLDivElement>(null);
  // False in the server's HTML. The controls stay disabled until React has taken
  // over, because an earlier click would be silently undone.
  const ready = useSyncExternalStore(subscribeNever, () => true, () => false);

  const max = TEMPLATES[template].max;
  const available = offers.filter((o) => o.offer_type === type);
  // Offers that vanished after a refresh drop out of the selection by themselves.
  const chosen = selected.map((id) => available.find((o) => o.id === id)).filter((o): o is BuilderOffer => !!o);
  const logoUrl = publicImage("store-logos", store.logo_path);
  const images = useImageData([logoUrl, ...chosen.map((o) => publicImage("product-images", o.image_path))]);
  const failed = chosen.filter((o) => images.failed.includes(publicImage("product-images", o.image_path) ?? ""));
  const text = posterTextSchema.safeParse({ headline, message });
  const textError = (field: string) => text.error?.issues.find((i) => i.path[0] === field)?.message;

  function changeType(next: OfferType) {
    const d = DEFAULTS[next];
    // Keep wording the person has edited; swap it only if it's still ours.
    if (Object.values(DEFAULTS).some((x) => x.headline === headline)) setHeadline(d.headline);
    if (Object.values(DEFAULTS).some((x) => x.message === message)) setMessage(d.message);
    setType(next); setTemplate(d.template); setSelected(pick(next, TEMPLATES[d.template].max));
  }
  function changeTemplate(next: PosterTemplate) {
    const limit = TEMPLATES[next].max;
    if (chosen.length > limit) toast.info(`${TEMPLATES[next].name} fits ${limit} products, so the first ${limit} were kept.`);
    setTemplate(next); setSelected(chosen.slice(0, limit).map((o) => o.id));
  }
  function toggle(id: string) {
    if (selected.includes(id)) setSelected(selected.filter((x) => x !== id));
    else if (chosen.length >= max) toast.info(`${TEMPLATES[template].name} fits ${max} products. Remove one first.`);
    else setSelected([...chosen.map((o) => o.id), id]);
  }

  async function download() {
    if (!poster.current || !text.success || chosen.length === 0) return;
    const ids = chosen.map((o) => o.id);
    setStage("Checking prices");
    try {
      const fresh = await attempt(() => getPosterOffers(ids));
      if (!fresh.ok) return;
      const current = new Map(fresh.data.map((o) => [o.id, o.updated_at]));
      if (chosen.some((o) => current.get(o.id) !== o.updated_at)) {
        router.refresh();
        toast.warning("Some of these offers just changed. Check the updated poster, then download again.");
        return;
      }
      setStage("Drawing poster");
      const blob = await renderPoster(poster.current, format);

      setStage("Saving");
      const { extension, mime } = FORMATS[format];
      const path = `${store.id}/${crypto.randomUUID()}.${extension}`;
      const supabase = createClient();
      const upload = await supabase.storage.from("generated-posters").upload(path, blob, { contentType: mime });
      if (upload.error) return void toast.error("The poster couldn't be saved, so it wasn't downloaded. Your store may be suspended, or the connection dropped.");
      const { error } = await supabase.rpc("create_poster", {
        p_template: template, p_format: format, p_offer_type: type, p_headline: text.data.headline,
        p_message: text.data.message, p_file_path: path, p_offer_ids: ids,
      });
      if (error) {
        await supabase.storage.from("generated-posters").remove([path]);
        return void toast.error(error.code === "42501" ? `${error.message}.` : "The poster couldn't be recorded, so it wasn't downloaded. Please try again.");
      }
      saveFile(blob, `${store.slug}-${type.toLowerCase().replace("_", "-")}-poster.${extension}`);
      toast.success(`${FORMATS[format].label} poster downloaded`);
      router.refresh();
    } catch (error) {
      console.error("[poster export]", error);
      toast.error("The poster couldn't be created in this browser. Try another format, or reload the page.");
    } finally {
      setStage(null);
    }
  }

  return (
    <fieldset disabled={!ready} className="contents">
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_minmax(0,440px)]">
      <div className="grid min-w-0 gap-5">
        <Step number={1} title="Offer type">
          <div role="radiogroup" aria-label="Offer type" className="grid grid-cols-3 gap-2.5">
            {OFFER_TYPES.map((t) => {
              const count = offers.filter((o) => o.offer_type === t).length;
              return (
                <label key={t} className={cn(choice, "cursor-pointer p-3 sm:p-4", type === t ? "border-forest bg-lime-soft" : "border-line hover:border-forest/40")}>
                  <input type="radio" name="offer-type" className="sr-only" checked={type === t} onChange={() => changeType(t)} />
                  <span className="block text-sm font-bold sm:text-base">{OFFER_TYPE_LABEL[t]}</span><span className="text-xs text-muted sm:text-sm">{count} {count === 1 ? "offer" : "offers"}</span>
                </label>
              );
            })}
          </div>
        </Step>

        <Step number={2} title="Products" note={`${chosen.length} of ${max} chosen`}>
          {available.length ? (
            <ul className="grid grid-cols-1 max-h-96 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {available.map((o) => {
                const on = selected.includes(o.id);
                return (
                  <li key={o.id}>
                    <label className={cn(choice, "flex cursor-pointer items-center gap-3 p-2.5", on ? "border-forest bg-lime-soft" : "border-line hover:border-forest/40")}>
                      <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(o.id)} />
                      <span className="relative size-12 shrink-0 overflow-hidden rounded-lg"><ProductImage path={o.image_path} category={o.product_category} alt="" sizes="48px" /></span>
                      <span className="min-w-0 flex-1 text-sm"><span className="line-clamp-1 font-semibold">{o.product_name}</span><span className="line-clamp-1 text-muted">{formatPrice(o.offer_price)}. {formatValidity(o.starts_at, o.expires_at)}</span></span>
                      <span className={cn("grid size-5 shrink-0 place-items-center rounded-md border-2", on ? "border-forest bg-forest text-lime" : "border-line")} aria-hidden>{on && <Check className="size-3.5" strokeWidth={3} />}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon={Tag} title={`No ${OFFER_TYPE_LABEL[type].toLowerCase()}s to print`} className="py-6" action={<Button asChild variant="outline" size="sm"><Link href="/supermarket/offers/new">Add an offer</Link></Button>}>Published offers that haven&apos;t expired appear here.</EmptyState>
          )}
        </Step>

        <Step number={3} title="Design">
          <div role="radiogroup" aria-label="Design" className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {TEMPLATE_KEYS.map((key) => {
              const t = TEMPLATES[key];
              return (
                <label key={key} className={cn(choice, "flex cursor-pointer gap-3 p-3 sm:block", template === key ? "border-forest bg-lime-soft" : "border-line hover:border-forest/40")}>
                  <input type="radio" name="template" className="sr-only" checked={template === key} onChange={() => changeTemplate(key)} />
                  <TemplateSwatch template={key} className="h-16 w-12 shrink-0 sm:mb-3 sm:h-20 sm:w-full" />
                  <span><span className="block text-sm font-bold">{t.name}</span><span className="block text-xs leading-snug text-muted">{t.about}</span></span>
                </label>
              );
            })}
          </div>
        </Step>

        <Step number={4} title="Wording">
          <div className="grid gap-4">
            <Field label="Headline" hint={`${headline.length} of 60 characters`} error={textError("headline")}><Input value={headline} maxLength={60} onChange={(e) => setHeadline(e.target.value)} /></Field>
            <Field label="Promotional text" optional hint={`${message.length} of 140 characters`} error={textError("message")}><Textarea value={message} maxLength={140} onChange={(e) => setMessage(e.target.value)} className="min-h-20" /></Field>
          </div>
        </Step>
      </div>

      <div className="grid min-w-0 gap-4 lg:sticky lg:top-24">
        <Preview>
          {chosen.length ? (
            <Poster ref={poster} template={template} headline={headline} message={message}
              store={{ name: store.name, logo: logoUrl ? images.data[logoUrl] ?? null : null, address: store.address, phone: store.phone }}
              offers={chosen.map((o) => ({ ...o, image: images.data[publicImage("product-images", o.image_path) ?? ""] ?? null }))} />
          ) : null}
        </Preview>
        {failed.length > 0 && <p role="status" className="flex gap-2 rounded-xl bg-warn-soft px-3.5 py-3 text-sm text-warn"><ImageOff className="mt-0.5 size-4 shrink-0" aria-hidden />The image for {failed.map((o) => o.product_name).join(", ")} couldn&apos;t load. The poster will show an icon instead.</p>}
        <Card className="p-4">
          <div role="radiogroup" aria-label="File format" className="grid grid-cols-3 gap-2">
            {(Object.keys(FORMATS) as PosterFormat[]).map((f) => (
              <label key={f} className={cn(choice, "cursor-pointer px-3 py-2.5", format === f ? "border-forest bg-lime-soft" : "border-line hover:border-forest/40")}>
                <input type="radio" name="format" className="sr-only" checked={format === f} onChange={() => setFormat(f)} />
                <span className="block text-sm font-bold">{FORMATS[f].label}</span><span className="block text-xs leading-snug text-muted">{FORMATS[f].about}</span>
              </label>
            ))}
          </div>
          <Button size="lg" className="mt-3 w-full" onClick={download} loading={!!stage} disabled={chosen.length === 0 || !text.success || images.loading}>
            {stage ? `${stage}…` : images.loading ? "Loading images…" : <><Download />Download {FORMATS[format].label}</>}
          </Button>
          <p className="mt-2.5 text-center text-xs text-muted">A copy is kept in your poster library.</p>
        </Card>
      </div>
    </div>
    </fieldset>
  );
}

/** Shows the full-size poster scaled to whatever width is available. */
function Preview({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setScale(entry!.contentRect.width / POSTER_WIDTH));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} role="region" aria-label="Poster preview" className="relative w-full overflow-hidden rounded-2xl bg-cream-deep shadow-lift" style={{ aspectRatio: `${POSTER_WIDTH} / ${POSTER_HEIGHT}` }}>
      {children
        ? scale > 0 ? <div className="absolute top-0 left-0 origin-top-left" style={{ transform: `scale(${scale})` }}>{children}</div> : <Loader2 className="absolute inset-0 m-auto animate-spin text-muted" aria-label="Loading preview" />
        : <div className="grid h-full place-items-center"><EmptyState icon={Tag} title="Choose a product">Your poster appears here as soon as you pick at least one offer.</EmptyState></div>}
    </div>
  );
}

export function TemplateSwatch({ template, className }: { template: PosterTemplate; className?: string }) {
  const [bg, main, accent] = TEMPLATES[template].swatch;
  return (
    <span aria-hidden className={cn("flex flex-col gap-1 overflow-hidden rounded-lg border border-black/10 p-2", className)} style={{ background: bg }}>
      <span className="h-1/4 w-4/5 rounded-sm" style={{ background: main }} />
      <span className="grid flex-1 grid-cols-2 gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className="rounded-sm" style={{ background: i % 3 ? main : accent, opacity: i % 3 ? 0.35 : 1 }} />)}</span>
    </span>
  );
}
