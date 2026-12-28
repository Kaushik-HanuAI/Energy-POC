import type { Metadata } from "next";
import ContentPage from "@/components/ContentPage";

export const metadata: Metadata = { title: "Degradation & Performance" };
export default function Page() {
  return <ContentPage name="degradation" title="Degradation & Performance" tone="degradation" />;
}
