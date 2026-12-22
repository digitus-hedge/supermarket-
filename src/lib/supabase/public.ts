import "server-only";
import { createClient as create } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { env } from "@/lib/env";

/** Anonymous client for the shopper site. Never carries a session. */
export const createPublicClient = () =>
  create<Database>(env.supabaseUrl, env.supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
