import type { Metadata } from "next";
import ContentPage from "@/components/ContentPage";

export const metadata: Metadata = { title: "Power Plant Solution Proposal" };
export default function Page() {
  return <ContentPage name="solution" title="Power Plant Solution Proposal" tone="solution" />;
}
