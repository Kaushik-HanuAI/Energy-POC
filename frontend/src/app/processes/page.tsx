import type { Metadata } from "next";
import ContentPage from "@/components/ContentPage";

export const metadata: Metadata = { title: "Technical Processes" };
export default function Page() {
  return <ContentPage name="processes" title="Technical Processes" tone="docs" />;
}
