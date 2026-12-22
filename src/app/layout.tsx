import type { Metadata, Viewport } from "next";
import { DM_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import { NavigationProgress } from "@/components/layout/NavigationProgress";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: {
    default: "Bagiee Bags — Everything's About Charm",
    template: "%s — Bagiee Bags",
  },
  description:
    "Bag charm macrame handmade yang playful dan personal. Pilih warna, tambahkan photo frame, dan jadikan tasmu benar-benar milikmu.",
  icons: { icon: "/assets/logo/logo_rb_bagiee.bags.ico" },
};

export const viewport: Viewport = {
  themeColor: "#f6c7c9",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${jakarta.variable} ${dmMono.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
