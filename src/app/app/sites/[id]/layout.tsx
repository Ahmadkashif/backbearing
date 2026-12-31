import type { ReactNode } from "react";
import { SiteNav } from "@/client/site-nav";
import { getSite } from "@/product/book";
import { found } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  const ws = await pageWorkspace(), site = await params.then((p) => found(() => getSite(ws, p.id)));
  return <><p className="site-name">{site.name}</p><SiteNav id={site.id} />{children}</>;
}
