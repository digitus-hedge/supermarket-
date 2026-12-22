"use server";
import { fail, ok, type Result } from "@/lib/result";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Matches coordinates to the nearest served area. They are rounded to about
 * 1 km, used for this lookup and not stored.
 */
export async function findArea(latitude: number, longitude: number): Promise<Result<{ value: string; name: string } | null>> {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    return fail("Those coordinates aren't valid.");
  }
  const { data, error } = await createPublicClient().rpc("nearest_area", {
    p_lat: Math.round(latitude * 100) / 100, p_lng: Math.round(longitude * 100) / 100,
  });
  if (error) return fail("We couldn't look up your area just now.");
  const area = data[0];
  return ok(area ? { value: `area.${area.id}`, name: area.name } : null);
}
