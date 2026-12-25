import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { AppShell } from "@/components/app-shell";
import { PWARegister } from "@/components/pwa-register";
import { THEME_INIT_SCRIPT } from "@/components/theme-provider";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";

const sans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
});

const heading = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "EMI calculator",
    "loan EMI calculator",
    "home loan EMI calculator",
    "part payment calculator",
    "loan prepayment calculator",
    "foreclosure calculator",
    "loan amortization schedule",
    "loan tracker",
    "credit score",
  ],
  alternates: { canonical: "/" },
  manifest: "/manifest.json",
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    locale: "en_IN",
  },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION },
  robots: { index: true, follow: true },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // A cheap hint (not a security check) so logged-out visitors and search crawlers get the
  // landing page rendered on the server instead of a blank page while the client checks login.
  const hasSession = (await cookies()).has("session");

  return (
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${heading.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <Providers>
          <PWARegister />
          <AppShell hasSession={hasSession}>{children}</AppShell>
        </Providers>
        <SpeedInsights />
      </body>
    </html>
  );
}
