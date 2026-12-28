import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import Shell from "@/components/Shell";
import "./globals.css";

const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400"], variable: "--font-plex-mono" });

export const metadata: Metadata = {
  title: { default: "Power Plant Knowledge", template: "%s | Power Plant Knowledge" },
  description: "Power plant documents explained visually, a solution proposal and semantic document search.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#10293a" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${sans.variable} ${mono.variable}`}><body><Shell>{children}</Shell></body></html>;
}
