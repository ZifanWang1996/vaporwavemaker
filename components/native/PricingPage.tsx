import SeriesOffer from "./SeriesOffer";
import PaymentNotice from "./PaymentNotice";
import { Faq, Intro, Section, Shell } from "./PageParts";
import type { NativeRouteProps } from "./registry";

export default function PricingPage(props: NativeRouteProps) {
  const { content } = props;
  const free = content.ctas.find(cta => cta.href === "/" && (!cta.action || cta.action === "link"));
  return <Shell {...props}>
    <Intro content={content} label="Single covers & series" />
    <PaymentNotice page="pricing" />
    {content.sections.map(section => {
      if (section.id === "plans") {
        const [single] = section.items ?? [];
        return <section className="copy-section" id={section.id} key={section.id}>
          <h2>{section.title}</h2>
          <div className="plan-grid">
            {single && <article className="panel plan"><small className="eyebrow">Available now</small><h3>{single.title}</h3><p>{single.body}</p><p>Watermark-free 1080 × 1080 PNG. No account required.</p>{free && <a className="button primary" href={free.href}>{free.label}</a>}</article>}
            <SeriesOffer />
          </div>
        </section>;
      }
      const table = section.table;
      return <Section key={section.id} section={section}>
        {table && <table className="comparison"><caption>{table.caption}</caption><thead><tr>{table.columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead><tbody>{table.rows.map(row => <tr key={row.recordKey ?? row.cells[0]}><th scope="row">{row.cells[0]}</th>{row.cells.slice(1).map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}</tbody></table>}
        {section.id === "checkout" && <p><a href="/api/pay/portal" data-shipsite-billing-portal>Manage or cancel subscription</a> · <a href="/contact/">Billing support</a></p>}
      </Section>;
    })}
    <Faq faq={content.faq} />
  </Shell>;
}
