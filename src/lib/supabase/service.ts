import "server-only";
import { createClient as create } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { env } from "@/lib/env";

/**
 * Bypasses row level security. Its only use is managing store logins from the
 * admin portal, because creating auth users needs the secret key. Callers must
 * have passed requireAdmin() first. Never use it for tenant or shopper data.
 */
export function createServiceClient() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return null;
  return create<Database>(env.supabaseUrl, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
