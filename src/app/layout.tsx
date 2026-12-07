import type { Metadata } from "next";
import {
  Barlow_Condensed,
  Instrument_Sans,
  Inter,
  Red_Hat_Mono,
  Wix_Madefor_Display,
} from "next/font/google";
import { SAAS_DEFAULT_DESCRIPTION, SAAS_DEFAULT_TITLE } from "@/modules/saas/seo";
import "./globals.css";

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  weight: ["600", "700", "800"],
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

const wixMadeforDisplay = Wix_Madefor_Display({
  variable: "--font-wix-madefor",
  weight: ["600", "700"],
  subsets: ["latin"],
});

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

const redHatMono = Red_Hat_Mono({
  variable: "--font-red-hat-mono",
  weight: ["500"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: SAAS_DEFAULT_TITLE,
  description: SAAS_DEFAULT_DESCRIPTION,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${barlowCondensed.variable} ${inter.variable} ${wixMadeforDisplay.variable} ${instrumentSans.variable} ${redHatMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-[#241F21] font-sans selection:bg-[#F58321] selection:text-[#241F21]">
        {children}
      </body>
    </html>
  );
}
