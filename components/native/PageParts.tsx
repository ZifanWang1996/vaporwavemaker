import { CoverPageCounter } from "./CoverCounter";
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import type { ReactNode } from "react";
import type { PageContent, PageSection } from "../../lib/content";
import type { NativeRouteProps } from "./registry";

export function Prose({ text }: { text: string }) {
  const parts = text.split(/\[([^\]]+)\]\((\/[^\s)]*|https:\/\/[^\s)]+)\)/g);
  return parts.map((part, i) => i % 3 === 1 ? <a key={i} href={parts[i + 1]}>{part}</a> : i % 3 === 0 ? part : null);
}

export function Shell({ route, config, children }: Pick<NativeRouteProps, "route" | "config"> & { children: ReactNode }) {
  return <>
    <CoverPageCounter />
    <a className="skip" href="#main">Skip to content</a>
    <SiteHeader route={route} config={config}/>
    <main className="wrap" id="main" tabIndex={-1}>{children}</main>
    <SiteFooter route={route} config={config}/>
  </>;
}

export function Intro({ content, label }: { content: PageContent; label: string }) {
  return <header className="intro"><h1>{content.h1}</h1><p><Prose text={content.heroText} /></p></header>;
}

export function Section({ section, children }: { section: PageSection; children?: ReactNode }) {
  return <section className="copy-section" id={section.id} aria-labelledby={`${section.id}-heading`}>
    <h2 id={`${section.id}-heading`}>{section.title}</h2>
    {section.body && <p><Prose text={section.body} /></p>}
    {children}
    {section.items?.length ? <div className="copy-items">{section.items.map(({ title, body }) => <div key={title}><h3>{title}</h3><p><Prose text={body} /></p></div>)}</div> : null}
    {section.steps?.length ? <ol className="copy-items steps">{section.steps.map(({ title, body }) => <li key={title}><h3>{title}</h3><p><Prose text={body} /></p></li>)}</ol> : null}
  </section>;
}

export function Faq({ faq }: Pick<PageContent, "faq">) {
  if (!faq?.length) return null;
  return <section className="copy-section faq"><h2>Frequently asked questions</h2>{faq.map(({ question, answer }) => <div key={question}><h3>{question}</h3><p><Prose text={answer} /></p></div>)}</section>;
}
