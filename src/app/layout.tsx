import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import { CartProvider } from "@/components/cart-provider";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Kartbuddy — know it's fresh before you go",
    template: "%s · Kartbuddy",
  },
  description:
    "Kartbuddy shows verified stock and freshness at your neighbourhood supermarket — checked by staff, timestamped, and mapped to the aisle.",
  applicationName: "Kartbuddy",
  icons: {
    icon: "/icon.svg",
    apple: "/apple-icon.png",
  },
  appleWebApp: {
    capable: true,
    title: "Kartbuddy",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#14532d",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="min-h-screen bg-paper text-ink antialiased">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
