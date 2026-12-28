import type { Metadata } from "next";
import Explorer from "@/components/Explorer";
export const metadata: Metadata = { title: "Document Explorer" };
export default function Page() { return <Explorer />; }
