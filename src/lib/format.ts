const TIME_ZONE = "Asia/Kolkata";

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const formatPrice = (value: number) =>
  Number.isInteger(value) ? rupees.format(value) : `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** discount = ((original - offer) / original) * 100. The database stores the same value. */
export function discountPercent(original: number, offer: number) {
  if (!(original > 0) || !(offer > 0) || offer > original) return 0;
  return Math.round(((original - offer) / original) * 10_000) / 100;
}
/** Whole number for display. Rounds down so a label never overstates a saving. */
export const discountLabel = (percent: number) => (percent >= 1 ? `${Math.floor(percent)}% off` : null);

const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: TIME_ZONE });
const dayYear = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: TIME_ZONE });
export const formatDay = (iso: string) => day.format(new Date(iso));
export const formatDate = (iso: string) => dayYear.format(new Date(iso));

export function formatValidity(from: string, to: string) {
  const [a, b] = [formatDay(from), formatDay(to)];
  return a === b ? `Valid ${b} only` : `Valid ${a} to ${b}`;
}

/** Offers run on store-local (India) calendar days: midnight to 23:59:59. */
const isoDay = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE });
export const toDateInput = (value: string | Date) => isoDay.format(new Date(value));
export const today = () => toDateInput(new Date());
export const startOfDay = (date: string) => new Date(`${date}T00:00:00+05:30`).toISOString();
export const endOfDay = (date: string) => new Date(`${date}T23:59:59+05:30`).toISOString();
export function addDays(date: string, days: number) {
  return toDateInput(new Date(Date.parse(`${date}T12:00:00+05:30`) + days * 86_400_000));
}

export function timeLeft(expiresAt: string, now = Date.now()) {
  const hours = (Date.parse(expiresAt) - now) / 3_600_000;
  if (hours <= 0) return "Ended";
  if (toDateInput(expiresAt) === toDateInput(new Date(now))) return "Ends today";
  if (toDateInput(expiresAt) === addDays(toDateInput(new Date(now)), 1)) return "Ends tomorrow";
  return `${Math.ceil(hours / 24)} days left`;
}

export type OfferState = "draft" | "upcoming" | "live" | "expired";
export function offerState(o: { publication_status: string; starts_at: string; expires_at: string }, now = Date.now()): OfferState {
  if (Date.parse(o.expires_at) <= now) return "expired";
  if (o.publication_status !== "published") return "draft";
  return Date.parse(o.starts_at) > now ? "upcoming" : "live";
}
