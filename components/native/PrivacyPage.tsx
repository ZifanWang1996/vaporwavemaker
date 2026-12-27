import { Intro, Section, Shell } from "./PageParts";
import type { NativeRouteProps } from "./registry";

export default function PrivacyPage(props: NativeRouteProps) {
  const { content } = props;
  return <Shell {...props}>
    <article><Intro content={content} label="Photo & account data" />
    <div className="policy">
      <nav className="panel policy-index" aria-label="On this page"><ul>{content.sections.map(s => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}</ul></nav>
      <div>{content.sections.map(s => <Section key={s.id} section={s} />)}</div>
    </div>
  </article></Shell>;
}
