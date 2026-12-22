import { config } from "dotenv";

config({ path: [".env.test.local", ".env.local"], quiet: true });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
// These tests create and delete stores and users. Refuse anything but a local
// stack unless someone opts in on purpose.
if (!/127\.0\.0\.1|localhost/.test(url) && process.env.ALLOW_REMOTE_TESTS !== "1") {
  throw new Error(`Integration tests only run against a local Supabase (got "${url}").`);
}
