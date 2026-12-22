import "@fontsource-variable/fraunces/full.css";
import "@fontsource/anton/latin.css";
import "@fontsource/yatra-one/latin.css";
import { Package } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { CATEGORY_ICON } from "@/components/shared/category-icon";
import type { PosterTemplate, ProductCategory } from "@/lib/constants";
import { formatPrice, formatValidity } from "@/lib/format";
import { gridFor, POSTER_HEIGHT, POSTER_WIDTH } from "@/lib/posters";
import { initials } from "@/lib/utils";

export type PosterOffer = {
  id: string; product_name: string; product_category: string; original_price: number; offer_price: number;
  discount_percent: number; starts_at: string; expires_at: string;
  /** Data URL once loaded. Null when there's no image or it failed to load. */
  image: string | null;
};
export type PosterProps = {
  store: { name: string; logo: string | null; address: string | null; phone: string | null };
  offers: PosterOffer[]; headline: string; message: string;
};

const off = (o: PosterOffer) => (o.discount_percent >= 1 ? Math.floor(o.discount_percent) : 0);

/** The window in which every offer on the poster is valid. */
export function posterValidity(offers: PosterOffer[]) {
  const from = offers.reduce((a, o) => (o.starts_at > a ? o.starts_at : a), offers[0]!.starts_at);
  const to = offers.reduce((a, o) => (o.expires_at < a ? o.expires_at : a), offers[0]!.expires_at);
  return from <= to ? formatValidity(from, to) : "See each product for dates";
}

/* eslint-disable @next/next/no-img-element -- posters embed data URLs, which next/image can't optimise. */
function Picture({ offer, style }: { offer: PosterOffer; style?: CSSProperties }) {
  const Icon = CATEGORY_ICON[offer.product_category as ProductCategory] ?? Package;
  return (
    <div style={{ position: "relative", overflow: "hidden", minHeight: 0, minWidth: 0, ...style }}>
      {offer.image
        ? <img src={offer.image} alt={offer.product_name} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        : <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "#E7E0D0", color: "rgba(23,23,19,.35)" }}><Icon size={110} strokeWidth={1.4} /></div>}
    </div>
  );
}

function LogoMark({ store, size, radius }: { store: PosterProps["store"]; size: number; radius: number }) {
  return store.logo
    ? <img src={store.logo} alt="" style={{ width: size, height: size, borderRadius: radius, objectFit: "cover", flexShrink: 0 }} />
    : <div style={{ width: size, height: size, borderRadius: radius, background: "#171713", color: "#E9FF70", display: "grid", placeItems: "center", fontWeight: 800, fontSize: size * 0.4, flexShrink: 0 }}>{initials(store.name)}</div>;
}
/* eslint-enable @next/next/no-img-element */

const clamp = (lines: number): CSSProperties => ({ display: "-webkit-box", WebkitLineClamp: lines, WebkitBoxOrient: "vertical", overflow: "hidden" });

function Grid({ offers, maxColumns, gap, card }: { offers: PosterOffer[]; maxColumns: number; gap: number; card: (o: PosterOffer, wide: boolean, columns: number, side: boolean) => ReactNode }) {
  const { columns, firstSpan } = gridFor(offers.length, maxColumns);
  // Three rows of two leave short cells, so picture and text sit side by side.
  const side = columns === 2 && offers.length > 4;
  return (
    <div style={{ flex: 1, minHeight: 0, display: "grid", gap, gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridAutoRows: "minmax(0, 1fr)" }}>
      {offers.map((o, i) => (
        <div key={o.id} data-poster-offer={o.id} style={{ gridColumn: i === 0 ? `span ${firstSpan}` : undefined, minHeight: 0, minWidth: 0, display: "flex" }}>
          {card(o, columns === 1 ? offers.length > 1 : i === 0 && firstSpan > 1, columns, side)}
        </div>
      ))}
    </div>
  );
}

const footerLine = (s: PosterProps["store"]) => [s.address, s.phone].filter(Boolean).join("   ·   ");

function DailyFresh({ store, offers, headline, message }: PosterProps) {
  const solo = offers.length === 1;
  return (
    <div style={{ height: "100%", background: "#F3EEE3", color: "#171713", display: "flex", flexDirection: "column" }}>
      <header style={{ display: "flex", alignItems: "center", gap: 22, padding: "64px 72px 0" }}>
        <LogoMark store={store} size={92} radius={24} />
        <span style={{ fontSize: 38, fontWeight: 700, letterSpacing: "-.02em", flex: 1, minWidth: 0, ...clamp(1) }}>{store.name}</span>
        <span style={{ fontSize: 25, fontWeight: 600, border: "2.5px solid #171713", borderRadius: 99, padding: "13px 28px", whiteSpace: "nowrap" }}>{posterValidity(offers)}</span>
      </header>
      <h2 style={{ fontFamily: '"Fraunces Variable", Georgia, serif', fontVariationSettings: '"SOFT" 0, "WONK" 1', fontSize: headline.length > 34 ? 98 : 124, lineHeight: 1.04, fontWeight: 700, letterSpacing: "-.035em", margin: "44px 72px 26px", paddingBottom: 18, maxWidth: 1090, textWrap: "balance", ...clamp(3) }}>{headline}</h2>
      <div style={{ flex: 1, minHeight: 0, display: "flex", padding: "0 72px 56px" }}>
        <Grid offers={offers} maxColumns={2} gap={30} card={(o, wide) => (
          <article style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: wide ? "row" : "column", background: "#fff", borderRadius: 40, overflow: "hidden", boxShadow: "0 18px 50px -18px rgba(23,23,19,.3)" }}>
            <Picture offer={o} style={{ flex: wide ? "0 0 50%" : 1 }} />
            <div style={{ padding: solo ? "38px 48px 46px" : "26px 32px 32px", flex: wide ? 1 : undefined, display: "flex", flexDirection: "column", justifyContent: "center", minWidth: 0 }}>
              <h3 style={{ fontSize: solo ? 58 : wide ? 46 : 35, lineHeight: 1.12, fontWeight: 700, letterSpacing: "-.03em", ...clamp(wide ? 3 : 2) }}>{o.product_name}</h3>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 22, rowGap: 10, marginTop: solo ? 24 : 16 }}>
                <span style={{ background: "#E9FF70", color: "#171713", clipPath: "polygon(0 50%, 22px 0, 100% 0, 100% 100%, 22px 100%)", fontSize: solo ? 112 : wide ? 82 : 62, lineHeight: 1, fontWeight: 800, letterSpacing: "-.045em", padding: solo ? "18px 34px 22px 52px" : "12px 22px 14px 38px" }}>{formatPrice(o.offer_price)}</span>
                {o.original_price > o.offer_price && <s style={{ fontSize: solo ? 52 : 34, color: "#6f6d61", fontWeight: 500 }}>{formatPrice(o.original_price)}</s>}
                {off(o) > 0 && <span style={{ background: "#171713", color: "#fff", borderRadius: 14, fontSize: solo ? 40 : 27, fontWeight: 700, padding: solo ? "12px 22px" : "8px 15px", marginLeft: solo ? "auto" : 0 }}>{off(o)}% off</span>}
              </div>
            </div>
          </article>
        )} />
      </div>
      <footer style={{ background: "#171713", color: "#fff", padding: "38px 72px 42px" }}>
        {message && <p style={{ fontSize: 36, fontWeight: 600, letterSpacing: "-.02em", color: "#E9FF70", ...clamp(2) }}>{message}</p>}
        <p style={{ fontSize: 24, marginTop: message ? 8 : 0, opacity: 0.85, ...clamp(1) }}>{footerLine(store) || store.name}</p>
      </footer>
    </div>
  );
}

function WeeklyBlast({ store, offers, headline, message }: PosterProps) {
  const display: CSSProperties = { fontFamily: "Anton, Impact, sans-serif", fontWeight: 400, textTransform: "uppercase" };
  const best = Math.max(...offers.map(off));
  return (
    <div style={{ height: "100%", background: "#E9FF70", color: "#171713", display: "flex", flexDirection: "column", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: -330, top: -700, width: 1900, height: 1900, background: "repeating-conic-gradient(#DCFB62 0deg 7deg, transparent 7deg 14deg)" }} />
      <header style={{ position: "relative", padding: "46px 56px 34px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <LogoMark store={store} size={76} radius={16} />
          <span style={{ fontSize: 36, fontWeight: 800, letterSpacing: "-.02em", ...clamp(1) }}>{store.name}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 30, marginTop: 24 }}>
          <h2 style={{ ...display, fontSize: headline.length > 30 ? 112 : headline.length > 20 ? 134 : 168, lineHeight: 1.04, flex: 1, minWidth: 0, textWrap: "balance", ...clamp(3) }}>{headline}</h2>
          {best > 0 && (
            <div style={{ ...display, width: 264, height: 264, flexShrink: 0, borderRadius: "50%", background: "#F45B35", color: "#171713", display: "grid", placeContent: "center", textAlign: "center", rotate: "8deg", boxShadow: "0 0 0 10px #E9FF70, 0 0 0 16px #F45B35" }}>
              <span style={{ fontSize: 34, lineHeight: 1.1 }}>Save up to</span><span style={{ fontSize: 122, lineHeight: 1.05 }}>{best}%</span>
            </div>
          )}
        </div>
      </header>
      <div style={{ position: "relative", background: "#171713", color: "#E9FF70", padding: "15px 56px", display: "flex", justifyContent: "space-between", gap: 30, fontSize: 30, fontWeight: 700 }}>
        <span style={{ ...clamp(1) }}>{message || "This week only"}</span><span style={{ whiteSpace: "nowrap" }}>{posterValidity(offers)}</span>
      </div>
      <div style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", padding: "34px 56px 34px" }}>
        <Grid offers={offers} maxColumns={3} gap={24} card={(o, wide, columns, side) => {
          const small = columns === 3, row = wide || side;
          return (
            <article style={{ flex: 1, minWidth: 0, position: "relative", display: "flex", flexDirection: row ? "row" : "column", background: "#fff", border: "6px solid #171713", borderRadius: 18, overflow: "hidden" }}>
              <Picture offer={o} style={{ flex: row ? "0 0 46%" : 1 }} />
              {off(o) > 0 && <span style={{ ...display, position: "absolute", left: 0, top: 0, background: "#F45B35", color: "#171713", fontSize: small ? 38 : side && !wide ? 40 : 52, lineHeight: 1, padding: small ? "10px 15px 13px" : "13px 20px 17px", borderBottomRightRadius: 14 }}>{off(o)}% off</span>}
              <div style={{ padding: small ? "14px 18px 14px" : side && !wide ? "16px 18px" : "20px 26px 20px", flex: row ? 1 : undefined, display: "flex", flexDirection: "column", justifyContent: "center", minWidth: 0 }}>
                <h3 style={{ fontSize: wide ? 40 : small ? 25 : side ? 28 : 31, lineHeight: 1.16, fontWeight: 700, letterSpacing: "-.02em", ...clamp(row ? 3 : 2) }}>{o.product_name}</h3>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: 14, marginTop: 4 }}>
                  <span style={{ fontWeight: 900, letterSpacing: "-.055em", color: "#D9431D", fontSize: wide ? 104 : small ? 58 : side ? 68 : 76, lineHeight: 1.1 }}>{formatPrice(o.offer_price)}</span>
                  {o.original_price > o.offer_price && <s style={{ fontSize: wide ? 40 : small ? 25 : 32, fontWeight: 600, color: "#6f6d61" }}>{formatPrice(o.original_price)}</s>}
                </div>
              </div>
            </article>
          );
        }} />
      </div>
      <footer style={{ position: "relative", background: "#F45B35", color: "#171713", padding: "22px 56px 25px", fontSize: 26, fontWeight: 600 }}><span style={{ ...clamp(1) }}>{footerLine(store) || store.name}</span></footer>
    </div>
  );
}

/** Marigold garland across the top edge. */
function Garland() {
  const swags = 5, width = POSTER_WIDTH / swags;
  const flowers: ReactNode[] = [];
  for (let s = 0; s < swags; s++) for (let i = 0; i <= 10; i++) {
    const t = i / 10, x = (s + t) * width, y = 6 + Math.sin(t * Math.PI) * 74;
    flowers.push(<g key={`${s}-${i}`} transform={`translate(${x} ${y})`}><circle r="17" fill={i % 2 ? "#F59A1B" : "#FFC63D"} /><circle r="10" fill={i % 2 ? "#FFB23A" : "#F59A1B"} /><circle r="4" fill="#B5470F" /></g>);
  }
  for (let s = 0; s <= swags; s++) for (let i = 0; i < 5; i++)
    flowers.push(<g key={`d${s}-${i}`} transform={`translate(${s * width} ${28 + i * 29})`}><circle r={16 - i} fill={i % 2 ? "#FFC63D" : "#F59A1B"} /><circle r={8 - i} fill="#B5470F" opacity=".55" /></g>);
  return <svg width={POSTER_WIDTH} height="180" style={{ position: "absolute", top: 0, left: 0 }} aria-hidden>{flowers}</svg>;
}

function Mandala({ size, style }: { size: number; style: CSSProperties }) {
  const ring = (count: number, r: number, rx: number, ry: number) =>
    Array.from({ length: count }, (_, i) => <ellipse key={`${r}-${i}`} cx="0" cy={-r} rx={rx} ry={ry} transform={`rotate(${(360 / count) * i})`} />);
  return (
    <svg viewBox="-200 -200 400 400" width={size} height={size} style={{ position: "absolute", ...style }} aria-hidden>
      <g fill="none" stroke="#F3EEE3" strokeWidth="2">{ring(12, 55, 14, 30)}{ring(18, 105, 15, 32)}{ring(28, 158, 14, 30)}<circle r="26" /><circle r="80" /><circle r="132" /><circle r="190" /></g>
    </svg>
  );
}

function FestivalSpecial({ store, offers, headline, message }: PosterProps) {
  const display: CSSProperties = { fontFamily: "'Yatra One', Georgia, serif", fontWeight: 400 };
  return (
    <div style={{ height: "100%", background: "radial-gradient(circle at 50% 16%, #F45B35 0%, #D0421C 44%, #8E2B0D 100%)", color: "#F3EEE3", display: "flex", flexDirection: "column", position: "relative", overflow: "hidden" }}>
      <Mandala size={980} style={{ left: 130, top: -210, opacity: 0.22 }} />
      <Mandala size={560} style={{ left: -280, bottom: -250, opacity: 0.25 }} />
      <Mandala size={560} style={{ right: -280, bottom: -250, opacity: 0.25 }} />
      <Garland />
      <header style={{ position: "relative", textAlign: "center", padding: "176px 90px 0", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, maxWidth: "100%" }}><LogoMark store={store} size={74} radius={37} /><span style={{ fontSize: 35, fontWeight: 700, ...clamp(1) }}>{store.name}</span></div>
        <h2 style={{ ...display, color: "#F3EEE3", fontSize: headline.length > 32 ? 90 : 118, lineHeight: 1.12, margin: "18px 0 6px", textWrap: "balance", ...clamp(2) }}>{headline}</h2>
        {message && <p style={{ fontSize: 33, lineHeight: 1.3, maxWidth: 950, ...clamp(2) }}>{message}</p>}
      </header>
      <div style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", padding: "36px 74px 32px" }}>
        <Grid offers={offers} maxColumns={2} gap={28} card={(o, wide, _, side) => {
          const row = wide || side, arch = 150;
          return (
            <article style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: row ? "row" : "column", background: "#F3EEE3", color: "#171713", borderRadius: row ? 36 : `${arch}px ${arch}px 30px 30px`, padding: 14, boxShadow: "0 0 0 3px #E9FF70, 0 24px 50px -20px rgba(0,0,0,.45)" }}>
              <Picture offer={o} style={{ flex: row ? "0 0 46%" : 1, borderRadius: row ? 24 : `${arch - 12}px ${arch - 12}px 16px 16px` }} />
              <div style={{ flex: row ? 1 : undefined, padding: wide ? "10px 26px" : row ? "6px 8px 6px 16px" : "14px 14px 6px", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center", minWidth: 0 }}>
                <h3 style={{ fontSize: wide ? 42 : side ? 27 : 31, lineHeight: 1.16, fontWeight: 700, letterSpacing: "-.02em", ...clamp(row ? 3 : 2) }}>{o.product_name}</h3>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "center", columnGap: 16, marginTop: 4 }}>
                  <span style={{ fontWeight: 850, fontSize: wide ? 92 : 62, lineHeight: 1.12, letterSpacing: "-.045em", color: "#A5340F" }}>{formatPrice(o.offer_price)}</span>
                  {o.original_price > o.offer_price && <s style={{ fontSize: wide ? 38 : 29, color: "#7d5a4c" }}>{formatPrice(o.original_price)}</s>}
                  {off(o) > 0 && <span style={{ background: "#E9FF70", color: "#171713", borderRadius: 99, fontSize: wide ? 29 : 24, fontWeight: 800, padding: "6px 17px", alignSelf: "center" }}>{off(o)}% off</span>}
                </div>
              </div>
            </article>
          );
        }} />
      </div>
      <footer style={{ position: "relative", textAlign: "center", padding: "0 80px 44px" }}>
        <p style={{ ...display, fontSize: 38, color: "#F3EEE3" }}>{posterValidity(offers)}</p>
        <p style={{ fontSize: 24, marginTop: 4, opacity: 0.9, ...clamp(1) }}>{footerLine(store)}</p>
      </footer>
    </div>
  );
}

const COMPONENTS: Record<PosterTemplate, (props: PosterProps) => ReactNode> = {
  DAILY_FRESH: DailyFresh, WEEKLY_BLAST: WeeklyBlast, FESTIVAL_SPECIAL: FestivalSpecial,
};

/** Renders at full design size. Needs at least one offer. */
export function Poster({ template, ref, ...props }: PosterProps & { template: PosterTemplate; ref?: React.Ref<HTMLDivElement> }) {
  if (props.offers.length === 0) return null;
  const Template = COMPONENTS[template];
  return (
    <div ref={ref} data-testid="poster" data-template={template} style={{ width: POSTER_WIDTH, height: POSTER_HEIGHT, overflow: "hidden", fontFamily: '"Inter Variable", Inter, sans-serif', lineHeight: 1.3 }}>
      <Template {...props} />
    </div>
  );
}
