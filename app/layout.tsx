import type { Metadata, Viewport } from "next";
import { Inter, Kanit, Geist_Mono } from "next/font/google";
import "./globals.css";
import {
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_TITLE,
  getSiteUrl,
} from "@/lib/seo";

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
  width: "device-width",
  initialScale: 1,
};

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const kanit = Kanit({
  variable: "--font-kanit",
  weight: ["300", "400", "500", "600", "700"],
  subsets: ["thai", "latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "education",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "th_TH",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
};

import AppLayout from "@/components/AppLayout";
import { getCachedSystemSettings, getCachedUserClassrooms } from "@/lib/cache";
import { getSession } from "@/lib/auth";
import { AlertTriangle, ShieldAlert, Info, CheckCircle2, XCircle } from "lucide-react";
import { ThemeProvider } from "@/components/ThemeProvider";
import CookieConsent from "@/components/CookieConsent";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [session, settings] = await Promise.all([
    getSession(),
    getCachedSystemSettings(),
  ]);
  const initialClassrooms = session
    ? await getCachedUserClassrooms(session.userId, session.role)
    : [];
  
  const isMaintenanceMode = settings?.maintenanceMode;
  const isAnnouncement = settings?.announcementEnabled;

  if (isMaintenanceMode && session?.role !== "ADMIN") {
    return (
      <html lang="th" suppressHydrationWarning>
        <body className={`${inter.variable} ${kanit.variable} ${geistMono.variable} font-sans antialiased bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 min-h-screen flex items-center justify-center`}>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <div className="text-center space-y-4 max-w-md p-6 bg-white/40 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl">
              <ShieldAlert className="size-16 text-orange-500 mx-auto animate-pulse" />
              <h1 className="text-2xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">ระบบกำลังปิดปรับปรุง</h1>
              <p className="text-zinc-500 dark:text-zinc-400 text-sm leading-relaxed">
                ขออภัยในความไม่สะดวก ขณะนี้เว็บไซต์กำลังอยู่ในช่วงปิดปรับปรุงและบำรุงรักษาระบบ (Maintenance Mode) 
                กรุณากลับมาใช้งานใหม่อีกครั้งในภายหลัง
              </p>
            </div>
          </ThemeProvider>
        </body>
      </html>
    );
  }
  const type = settings?.announcementType || "INFO";
  let bannerColors = "bg-blue-600/20 border-blue-500/30 text-blue-300";
  let Icon = Info;
  
  if (type === "WARNING") {
    bannerColors = "bg-amber-600/20 border-amber-500/30 text-amber-300";
    Icon = AlertTriangle;
  } else if (type === "ERROR") {
    bannerColors = "bg-red-600/20 border-red-500/30 text-red-300";
    Icon = XCircle;
  } else if (type === "SUCCESS") {
    bannerColors = "bg-emerald-600/20 border-emerald-500/30 text-emerald-300";
    Icon = CheckCircle2;
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: SITE_NAME,
        url: siteUrl,
        description: SITE_DESCRIPTION,
        inLanguage: "th-TH",
      },
      {
        "@type": "WebApplication",
        name: SITE_NAME,
        url: siteUrl,
        description: SITE_DESCRIPTION,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Any",
        inLanguage: "th-TH",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "THB",
        },
      },
    ],
  };

  return (
    <html lang="th" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${kanit.variable} ${geistMono.variable} font-sans antialiased bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {isAnnouncement && settings?.announcementText && (
            <div className={`w-full border-b px-4 py-2.5 text-xs sm:text-sm font-semibold text-center flex items-center justify-center gap-2 z-50 ${bannerColors}`}>
              <Icon className="size-4 shrink-0" />
              <span>{settings.announcementText}</span>
            </div>
          )}
          <AppLayout
            initialSession={session}
            initialClassrooms={initialClassrooms}
          >
            {children}
          </AppLayout>
          <CookieConsent />
        </ThemeProvider>
      </body>
    </html>
  );
}
