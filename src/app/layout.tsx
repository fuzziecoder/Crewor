import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-display",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "Crewor — Event Staffing & Crew Platform",
  description:
    "Mobile-first platform replacing WhatsApp event staffing in India. Apply in one tap, check in with QR, track pay clearly.",
  icons: {
    icon: "/brand/favicon.svg",
    apple: "/brand/crewor-app-icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFF7FB",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${outfit.variable} ${inter.variable}`}>
      <body className="bg-crewor-aurora min-h-dvh">{children}</body>
    </html>
  );
}
