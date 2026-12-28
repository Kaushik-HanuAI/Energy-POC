import type { Metadata } from "next";
import { Suspense } from "react";
import Viewer from "@/components/Viewer";
export const metadata: Metadata = { title: "Document" };
export default function Page() { return <Suspense><Viewer /></Suspense>; }
