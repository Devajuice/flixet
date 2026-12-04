import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LoadingScreen from "@/components/LoadingScreen";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/react";
import { WatchlistProvider } from "@/context/WatchlistContext";
import { ContinueWatchingProvider } from "@/context/ContinueWatchingContext";
import { HistoryProvider } from "@/context/HistoryContext";
import { ToastProvider } from "@/context/ToastContext";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const metadata = {
  metadataBase: new URL("https://flixet.devajuice.com"),
  alternates: {
    canonical: "/",
  },
  title: "Flixet - Watch Movies & TV Shows Free",
  description:
    "Stream movies and TV shows for free. No subscription required. Watch thousands of movies and series online.",
  keywords:
    "free movies, watch movies online, stream tv shows, free streaming, movies online, tv series streaming",
  authors: [{ name: "Devajuice" }],
  creator: "Devajuice",
  publisher: "Devajuice",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/site.webmanifest",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://flixet.devajuice.com",
    siteName: "Flixet",
    title: "Flixet - Watch Movies & TV Shows",
    description:
      "Stream thousands of movies and TV shows for free. No subscription required.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Flixet - Free Movies & TV Shows",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Flixet - Watch Movies & TV Shows",
    description:
      "Stream movies and TV shows for free. No subscription required.",
    images: ["/og-image.png"],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#0a0a0a",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: "Flixet",
      url: "https://flixet.devajuice.com",
      potentialAction: {
        "@type": "SearchAction",
        target: "https://flixet.devajuice.com/search?q={search_term_string}",
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      name: "Flixet",
      url: "https://flixet.devajuice.com",
      logo: "https://flixet.devajuice.com/android-chrome-512x512.png",
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <body className={plusJakartaSans.variable} suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <ToastProvider>
          <WatchlistProvider>
            <ContinueWatchingProvider>
              <HistoryProvider>
                <LoadingScreen />
                <a href="#main-content" className="skip-to-content">
                  Skip to main content
                </a>
                <Header />
                <main
                  id="main-content"
                  style={{
                    minHeight: "100vh",
                    paddingTop: "calc(var(--header-height) + 32px)",
                    paddingBottom: "var(--space-16)",
                  }}
                >
                  {children}
                </main>
                <Footer />
                <SpeedInsights />
                <Analytics />
              </HistoryProvider>
            </ContinueWatchingProvider>
          </WatchlistProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
