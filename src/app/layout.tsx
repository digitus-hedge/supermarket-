import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { env } from "@/lib/env";
import "@fontsource-variable/inter/wght.css";
import "@fontsource-variable/fraunces/full.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: "Offerly | Local offers, live now.", template: "%s | Offerly" },
  description: "See what supermarkets near you have on offer today. Live prices from real stores, no account needed.",
};
export const viewport: Viewport = { themeColor: "#171713" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body className="flex min-h-dvh flex-col">
        {children}
        {/* Scroll-reveal content stays visible when JavaScript never runs. */}
        <noscript><style>{"[data-reveal]{opacity:1!important;transform:none!important}"}</style></noscript>
        <Toaster position="top-center" toastOptions={{ classNames: { toast: "!rounded-full !font-sans !border !border-line !bg-white !text-ink", error: "!text-danger" } }} />
      </body>
    </html>
  );
}
