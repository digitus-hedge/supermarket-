/** What every server action returns. `error` is always safe to show. */
export type Result<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; field?: string };

export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const fail = (error: string, field?: string): { ok: false; error: string; field?: string } => ({ ok: false, error, field });

export const SUSPENDED = "Your store is suspended, so changes are turned off. Contact KadaPulse support to reactivate it.";

/** Translates a database error into something a person can act on. */
export function explain(error: { code?: string; message: string }, context: string) {
  console.error(`[${context}]`, error.code, error.message);
  switch (error.code) {
    case "42501": return "You don't have permission to do that.";
    case "23505": return "That name is already in use.";
    case "23503": return "This is still in use elsewhere, so it can't be changed or removed.";
    case "23514": return "Some of these details aren't valid. Check the form and try again.";
    default: return "Something went wrong on our side. Please try again.";
  }
}
