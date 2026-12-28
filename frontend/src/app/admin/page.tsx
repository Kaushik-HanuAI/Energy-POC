import type { Metadata } from "next";
import Admin from "@/components/Admin";
export const metadata: Metadata = { title: "Manage documents", robots: { index: false } };
export default function Page() { return <Admin />; }
