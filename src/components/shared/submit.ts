"use client";
import { toast } from "sonner";
import type { Result } from "@/lib/result";

/** Runs a server action, reports failures honestly, and survives a lost connection. */
export async function attempt<T>(action: () => Promise<Result<T>>): Promise<Result<T>> {
  let result: Result<T>;
  try {
    result = await action();
  } catch (error) {
    // redirect() and notFound() travel as errors that Next must receive.
    if (error && typeof error === "object" && "digest" in error && String(error.digest).startsWith("NEXT_")) throw error;
    result = { ok: false, error: "We couldn't reach the server. Check your connection and try again." };
  }
  if (!result.ok) toast.error(result.error);
  return result;
}
