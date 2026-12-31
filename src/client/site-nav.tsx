"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const tabs = [["", "Smell events"], ["/report", "Add reports"], ["/areas", "Areas"], ["/wind", "Wind"], ["/activity", "What was going on"], ["/patterns", "Patterns"]] as const;
export function SiteNav({ id }: { id: string }) {
  const path = usePathname(), root = `/app/sites/${id}`;
  return <nav aria-label="This site" className="tabs">{tabs.map(([p, t]) => <Link key={p} href={root + p} aria-current={path === root + p ? "page" : undefined}>{t}</Link>)}</nav>;
}
