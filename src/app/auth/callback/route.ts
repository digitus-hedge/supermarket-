import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safePath } from "@/lib/utils";

/** Finishes email links: password recovery and invitations. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safePath(searchParams.get("next")) ?? "/login";
  const code = searchParams.get("code");
  const token = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const supabase = await createClient();
  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : token && type
      ? await supabase.auth.verifyOtp({ token_hash: token, type })
      : { error: new Error("No code") };
  // Relative on purpose. request.url can name a different host than the one in
  // the address bar, and the session cookie just set would be lost there.
  return new NextResponse(null, { status: 307, headers: { Location: error ? "/login?error=link" : next } });
}
