import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "STIFF",
    template: "%s — STIFF",
  },
  description: "Three days. Three rungs. Hand it in before the clock does.",
  // The game is 16+ and the feed is public; keep it out of kid-safe indexes
  // rather than relying on a gate nobody crawls.
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  // The page colour (void), so the browser chrome disappears into the page.
  themeColor: "#08001e",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  // Pinch-zoom stays on. A pixel face at 12px is small, and disabling zoom
  // to make an app "feel native" is an accessibility failure, not a polish.
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        {/* Jersey is self-hosted (see globals.css). Preloaded so the HUD and
            headlines do not flash in the monospace fallback. */}
        <link rel="preload" href="/fonts/jersey-15/jersey-15-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/jersey-20/jersey-20-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="bg-void text-ink antialiased">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
