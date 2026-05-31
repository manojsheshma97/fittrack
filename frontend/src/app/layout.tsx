import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import Sidebar from "@/components/Sidebar";

// next/font self-hosts Inter — zero external network request, auto-preloaded
const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "FitTrack — AI Fitness Tracker",
  description: "Local AI-powered fitness and nutrition tracker",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <Providers>
          <div className="flex h-screen overflow-hidden">
            <Sidebar />
            <main className="flex-1 overflow-y-auto p-6" style={{ background: "#050810" }}>
              {children}
            </main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
