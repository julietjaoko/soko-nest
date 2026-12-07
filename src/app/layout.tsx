import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { DemoSwitcherBar } from "@/components/layout/DemoSwitcherBar";
import { SokoNestProvider } from "@/lib/store/SokoNestContext";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Soko Nest — Market-Edge Childcare OS",
  description:
    "Operating system, OTP safety layer, and verified-impact ledger for market-edge childcare in Kenya.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#0F5132",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#FAF9F6] text-[#1E293B] antialiased">
        <SokoNestProvider>
          <DemoSwitcherBar />
          <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
        </SokoNestProvider>
      </body>
    </html>
  );
}
