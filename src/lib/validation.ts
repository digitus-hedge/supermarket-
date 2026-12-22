import { z } from "zod";
import { OFFER_TYPES, PRODUCT_CATEGORIES, STORE_TYPES, SUBSCRIPTION_STATUSES } from "@/lib/constants";

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date");
const money = (label: string) =>
  z.string().trim()
    .regex(/^\d+(\.\d{1,2})?$/, `Enter the ${label} as a number, like 99 or 99.50`)
    .refine((v) => Number(v) > 0, `The ${label} must be more than zero`)
    .refine((v) => Number(v) < 10_000_000, `The ${label} is too large`);

export const offerSchema = z.object({
  product_name: text(120).min(2, "Enter the product name"),
  description: text(1000),
  image_path: z.string().max(200).nullable(),
  product_category: z.enum(PRODUCT_CATEGORIES, "Choose a product category"),
  original_price: money("original price"),
  offer_price: money("offer price"),
  offer_type: z.enum(OFFER_TYPES, "Choose an offer type"),
  badge: text(40),
  starts_on: date,
  expires_on: date,
  publication_status: z.enum(["draft", "published"]),
}).superRefine((v, ctx) => {
  if (Number(v.offer_price) > Number(v.original_price)) {
    ctx.addIssue({ code: "custom", path: ["offer_price"], message: "The offer price can't be higher than the original price" });
  }
  // Offers cover whole days, so a one-day offer starts and ends on the same date.
  if (v.expires_on < v.starts_on) {
    ctx.addIssue({ code: "custom", path: ["expires_on"], message: "The last day must be on or after the first day" });
  }
});
export type OfferInput = z.infer<typeof offerSchema>;

const contact = {
  description: text(1000),
  contact_email: z.union([z.literal(""), z.email("Enter a valid email address")]),
  contact_phone: z.union([z.literal(""), z.string().trim().regex(/^[+\d][\d\s()-]{4,28}$/, "Enter a valid phone number")]),
  address: text(400),
};

export const storeSchema = z.object({
  name: text(120).min(2, "Enter the store name"),
  slug: z.string().trim().min(2, "Enter a web address").max(80)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens"),
  store_type: z.enum(STORE_TYPES, "Choose a store type"),
  area_id: z.uuid("Choose an area"),
  subscription_status: z.enum(SUBSCRIPTION_STATUSES),
  ...contact,
});
export type StoreInput = z.infer<typeof storeSchema>;

export const storeProfileSchema = z.object(contact);
export type StoreProfileInput = z.infer<typeof storeProfileSchema>;

export const passwordSchema = z.string().min(8, "Use at least 8 characters").max(72, "Use at most 72 characters");
export const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});
export const storeUserSchema = z.object({
  full_name: text(120).min(2, "Enter the person's name"),
  email: z.email("Enter a valid email address"),
  password: passwordSchema,
});
export type StoreUserInput = z.infer<typeof storeUserSchema>;

export const posterTextSchema = z.object({
  headline: text(60).min(1, "Enter a headline"),
  message: text(140),
});
