"use client";

import { usePathname } from "next/navigation";
import type { NativeRouteProps } from "../native/registry";

type Props = Pick<NativeRouteProps, "config"> & {
  currentPath?: string;
  route?: NativeRouteProps["route"];
};

const normalize = (path: string) => path.replace(/\/+$/, "") || "/";

export function SiteHeader({ config, currentPath, route }: Props) {
  const pathname = usePathname();
  const activePath = normalize(pathname || currentPath || route?.path || "/");
  return <header className="mast"><div className="mast-inner wrap">
    <a className="wordmark" href="/">{config.brandLogo && <img alt="" src={config.brandLogo} width={32} height={32} />} {config.brandName}</a>
    <nav className="mast-nav" aria-label="Main navigation">{config.nav.map(link => <a key={link.href} href={link.href} aria-current={normalize(link.href) === activePath ? "page" : undefined}>{link.label}</a>)}</nav>
  </div></header>;
}

export function SiteFooter({ config }: Props) {
  return <footer className="foot"><div className="wrap"><span>{config.brandName}</span>
    {config.footerGroups?.map(group => <nav aria-label={group.title} key={group.title}><strong>{group.title}</strong>{group.links.map(link => <a key={link.href} href={link.href}>{link.label}</a>)}</nav>)}
    <small>{config.footerNote}</small>
    <a href="https://shipsite.ai">Made with ShipSite.ai</a>
  </div></footer>;
}
