import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { env } from "@/lib/env";
import "@fontsource-variable/inter/wght.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: "KadaPulse | Local deals. Live savings.", template: "%s | KadaPulse" },
  description: "See what's on offer today at supermarkets near you. Live prices, real savings, no account needed.",
};
export const viewport: Viewport = { themeColor: "#153C32" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body className="flex min-h-dvh flex-col">
        {children}
        <Toaster position="top-center" toastOptions={{ classNames: { toast: "!rounded-xl !font-sans", error: "!text-danger" } }} />
      </body>
    </html>
  );
}
