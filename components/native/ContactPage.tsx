import { Intro, Section, Shell } from "./PageParts";
import ContactForm from "./ContactForm";
import type { NativeRouteProps } from "./registry";

export default function ContactPage(props: NativeRouteProps) {
  const { content } = props;
  return <Shell {...props}>
    <article><Intro content={content} label="Support desk" />
    <ContactForm />
    <div className="service-copy">{content.sections.map(section => <Section key={section.id} section={section} />)}</div>
  </article></Shell>;
}
