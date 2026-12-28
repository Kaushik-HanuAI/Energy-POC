import type { Metadata } from "next";
import { Suspense } from "react";
import SearchPage from "@/components/SearchPage";
export const metadata: Metadata = { title: "Document Search" };
export default function Page() { return <Suspense><SearchPage /></Suspense>; }
