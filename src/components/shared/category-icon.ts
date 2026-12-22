import { Apple, Beef, Croissant, CupSoda, type LucideIcon, Milk, Package, Sparkles, SprayCan, Wheat } from "lucide-react";
import type { ProductCategory } from "@/lib/constants";

// Kept out of the "use client" image module so server components can read it.
export const CATEGORY_ICON: Record<ProductCategory, LucideIcon> = {
  "fruits-vegetables": Apple, "dairy-eggs": Milk, bakery: Croissant, staples: Wheat, "meat-seafood": Beef,
  "snacks-beverages": CupSoda, household: SprayCan, "personal-care": Sparkles, other: Package,
};
