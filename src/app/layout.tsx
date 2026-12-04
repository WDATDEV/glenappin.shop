import type { Metadata } from "next";
import { DM_Sans, Playfair_Display } from "next/font/google";

import { publicEnv, serverEnv } from "@/lib/env";

import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.NEXT_PUBLIC_SITE_URL),
  title: "Glen Appin",
  description: "Harris Tweed bags and accessories from Glen Appin of Scotland.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Keeps server env validation on the root layout so `next build` fails closed.
  void serverEnv;

  return (
    <html lang="en">
      <body
        className={`${dmSans.variable} ${playfair.variable} min-h-screen bg-neutral-50 font-sans text-neutral-950 antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
