import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Noto_Sans_Devanagari } from "next/font/google";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { LosStoreProvider } from "@/data/mockLosStore";
import { MobileFrameShell } from "@/components/layout/MobileFrameShell";
import "@/app/globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-mono",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: "MGHF Mobile LOS · Micro Housing & Shopkeeper Finance",
  description:
    "Multilingual (English, Hindi, Marathi) RBI-compliant Micro Housing Loan Origination System for field sales and credit officers.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${ibmPlexSans.variable} ${ibmPlexMono.variable} ${notoDevanagari.variable}`}
    >
      <body>
        <LocaleProvider>
          <LosStoreProvider>
            <MobileFrameShell>{children}</MobileFrameShell>
          </LosStoreProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
