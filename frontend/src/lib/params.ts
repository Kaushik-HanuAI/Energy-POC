"use client";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams as useNext } from "next/navigation";

/** Query parameters on a statically exported page. null until the browser is ready. */
export function useSearchParams(): URLSearchParams | null {
  const next = useNext(), path = usePathname();
  const [p, set] = useState<URLSearchParams | null>(null);
  useEffect(() => { set(new URLSearchParams(location.search)); }, [next, path]);
  return p;
}
