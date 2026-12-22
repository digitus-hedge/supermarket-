"use client";
import type { PosterFormat } from "@/lib/constants";
import { EXPORT_SCALE, FORMATS, POSTER_HEIGHT, POSTER_WIDTH } from "@/lib/posters";

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b && b.size > 0 ? resolve(b) : reject(new Error("The browser couldn't encode the poster"))), type, quality));

/** Turns the on-screen poster into a 2480 x 3508 file. */
export async function renderPoster(node: HTMLElement, format: PosterFormat): Promise<Blob> {
  const { toCanvas } = await import("html-to-image");
  // Load every face the templates use, so none falls back in the export.
  await Promise.all(['800 80px "Inter Variable"', '400 80px "Anton"', '400 80px "Yatra One"'].map((f) => document.fonts.load(f, "A₹1")));
  await document.fonts.ready;
  await Promise.all([...node.querySelectorAll("img")].map((img) => img.decode()));

  const canvas = await toCanvas(node, {
    width: POSTER_WIDTH, height: POSTER_HEIGHT, pixelRatio: EXPORT_SCALE, backgroundColor: "#ffffff", skipAutoScale: true,
  });
  if (canvas.width !== POSTER_WIDTH * EXPORT_SCALE || canvas.height !== POSTER_HEIGHT * EXPORT_SCALE) throw new Error("Unexpected poster size");

  if (format === "png") return toBlob(canvas, FORMATS.png.mime);
  if (format === "jpeg") return toBlob(canvas, FORMATS.jpeg.mime, 0.92);

  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const image = new Uint8Array(await (await toBlob(canvas, "image/jpeg", 0.95)).arrayBuffer());
  pdf.addImage(image, "JPEG", 0, 0, 210, 297);
  return pdf.output("blob");
}

export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
