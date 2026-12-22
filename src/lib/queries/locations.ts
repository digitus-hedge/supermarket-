import "server-only";
import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";

export type AreaNode = { id: string; name: string; latitude: number; longitude: number };
export type RegionNode = { id: string; name: string; areas: AreaNode[] };
export type DistrictNode = { id: string; name: string; regions: RegionNode[] };
export type StateNode = { id: string; name: string; districts: DistrictNode[] };

export const getLocationTree = cache(async (): Promise<StateNode[]> => {
  const { data, error } = await createPublicClient()
    .from("states")
    .select("id, name, districts(id, name, regions(id, name, areas(id, name, latitude, longitude)))")
    .order("name")
    .order("name", { referencedTable: "districts" })
    .order("name", { referencedTable: "districts.regions" })
    .order("name", { referencedTable: "districts.regions.areas" });
  if (error) throw new Error(`Locations: ${error.message}`);
  return data;
});

export const getSettings = cache(async () => {
  const { data, error } = await createPublicClient().from("app_settings").select("default_area_id, expiring_soon_days").single();
  if (error) throw new Error(`Settings: ${error.message}`);
  return data;
});
