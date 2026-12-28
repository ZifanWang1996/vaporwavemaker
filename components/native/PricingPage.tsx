import SeriesOffer from "./SeriesOffer";
import { Faq, Intro, Section, Shell } from "./PageParts";
import type { NativeRouteProps } from "./registry";

export default function PricingPage(props: NativeRouteProps) {
  const { content } = props;
  const free = content.ctas.find(cta => cta.href === "/" && (!cta.action || cta.action === "link"));
  return <Shell {...props}>
    <Intro content={content} label="Single covers & series" />
    <section className="ss-grid" aria-labelledby="series-example">
      <div className="ss-stack">
        <h2 id="series-example">One layout for every release</h2>
        <p><strong>Series · Coming soon.</strong> Save your palette and lettering positions once, then swap the photo and title for each new single without lining up the type again.</p>
        <p>We made these covers individually in the free editor. To recreate them, use the photos and titles shown, enter <strong>Late Signal</strong> as the artist and choose <strong>Neon rose</strong>. Keep the centered crop and default lettering positions.</p>
      </div>
      {[
        { photo: "stage", title: "Soundcheck", subject: "a guitarist on stage", credit: "Brett Sayles", source: "https://www.pexels.com/photo/unrecognizable-guitarist-playing-on-stage-near-microphone-and-dj-8186275/" },
        { photo: "pavement", title: "Last Train", subject: "street lights reflected on wet pavement", credit: "Mahmoud Nawawy", source: "https://www.pexels.com/photo/night-city-street-after-rain-11290329/" },
      ].map(({photo, title, subject, credit, source}) => <figure key={photo} className="ss-stack">
        <img src={`/images/${photo}-cover.webp`} width={640} height={640} alt={`${title} by Late Signal, with white lettering over ${subject}`} />
        <figcaption><strong>{title}</strong> · <a href={`/images/${photo}.jpg`} download>Download photo</a><br />Photo: <a href={source}>{credit} via Pexels</a></figcaption>
      </figure>)}
    </section>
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
      </Section>;
    })}
    <Faq faq={content.faq} />
  </Shell>;
}
