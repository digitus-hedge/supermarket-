"use client";
import { useEffect, useMemo, useState } from "react";

async function load(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) return null;
    const blob = await response.blob();
    // Decoding here means a corrupt file is caught before the export, not during it.
    (await createImageBitmap(blob)).close();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/** Loads images as data URLs, so preview and export use identical pixels. */
export function useImageData(urls: (string | null)[]) {
  const [loaded, setLoaded] = useState<Record<string, string | null>>({});
  const key = [...new Set(urls.filter((u): u is string => !!u))].sort().join("\n");
  const wanted = useMemo(() => (key ? key.split("\n") : []), [key]);
  const pending = wanted.filter((u) => !(u in loaded));

  useEffect(() => {
    let live = true;
    for (const url of wanted) void load(url).then((data) => { if (live) setLoaded((prev) => (url in prev ? prev : { ...prev, [url]: data })); });
    return () => { live = false; };
  }, [wanted]);

  return { data: loaded, loading: pending.length > 0, failed: wanted.filter((u) => loaded[u] === null) };
}
