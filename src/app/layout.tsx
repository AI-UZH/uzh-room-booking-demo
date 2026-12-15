import type { Metadata } from "next";
import { Source_Sans_3 } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { DemoOverlays } from "@/components/demo-overlays";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import "./globals.css";

const sourceSans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

export const metadata: Metadata = {
  title: "Room booking demo | Universität Zürich | UZH.ai",
  description:
    "A demonstration of a friendly, accessible room booking experience for the University of Zurich — built by UZH.ai with the help of AI. Not an official UZH service.",
  icons: { icon: "/images/uzhai-square.svg" },
};

async function isSuperAdminViewer(): Promise<boolean> {
  try {
    const profile = await getCurrentProfile(await createClient());
    return profile?.role === "super_admin";
  } catch {
    return false;
  }
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const isSuperAdmin = await isSuperAdminViewer();
  return (
    <html lang="en" className={`${sourceSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-white">
        <a
          href="#main"
          className="sr-only z-50 bg-uzh-blue px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        {children}
        <DemoOverlays isSuperAdmin={isSuperAdmin} />
        <Toaster position="top-center" closeButton duration={7000} />
      </body>
    </html>
  );
}
