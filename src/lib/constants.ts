import type { Database } from "@/lib/database.types";

type Enums = Database["public"]["Enums"];
export type OfferType = Enums["offer_type"];
export type StoreType = Enums["store_type"];
export type StoreStatus = Enums["store_status"];
export type SubscriptionStatus = Enums["subscription_status"];
export type PosterTemplate = Enums["poster_template"];
export type PosterFormat = Enums["poster_format"];

export const OFFER_TYPES = ["DAILY", "WEEKLY", "SPECIAL_DAY"] as const satisfies readonly OfferType[];
export const OFFER_TYPE_LABEL: Record<OfferType, string> = {
  DAILY: "Daily deal", WEEKLY: "Weekly offer", SPECIAL_DAY: "Special day",
};

export const PRODUCT_CATEGORIES = [
  "fruits-vegetables", "dairy-eggs", "bakery", "staples", "meat-seafood",
  "snacks-beverages", "household", "personal-care", "other",
] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
export const PRODUCT_CATEGORY_LABEL: Record<ProductCategory, string> = {
  "fruits-vegetables": "Fruits & vegetables", "dairy-eggs": "Dairy & eggs", bakery: "Bakery",
  staples: "Rice & staples", "meat-seafood": "Meat & seafood", "snacks-beverages": "Snacks & drinks",
  household: "Household", "personal-care": "Personal care", other: "Everything else",
};

export const STORE_TYPES = ["supermarket", "hypermarket"] as const satisfies readonly StoreType[];
export const STORE_TYPE_LABEL: Record<StoreType, string> = { supermarket: "Supermarket", hypermarket: "Hypermarket" };

export const SUBSCRIPTION_STATUSES = ["trial", "active", "past_due", "cancelled"] as const satisfies readonly SubscriptionStatus[];
export const SUBSCRIPTION_LABEL: Record<SubscriptionStatus, string> = {
  trial: "Trial", active: "Active", past_due: "Past due", cancelled: "Cancelled",
};
