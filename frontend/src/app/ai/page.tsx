import type { Metadata } from "next";
import ContentPage from "@/components/ContentPage";

export const metadata: Metadata = { title: "AI/ML Opportunities" };
export default function Page() {
  return <ContentPage name="ai" title="AI/ML Opportunities" tone="ai" />;
}
