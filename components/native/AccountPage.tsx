import AccountBilling from "./AccountBilling";
import PaymentNotice from "./PaymentNotice";
import { Intro, Section, Shell } from "./PageParts";
import type { NativeRouteProps } from "./registry";

export default function AccountPage(props: NativeRouteProps) {
  const { content } = props;
  return <Shell {...props}>
    <PaymentNotice page="account" />
    <Intro content={content} label="Cover layouts" />
    <AccountBilling />
    <div className="service-copy">{content.sections.map(section => <Section key={section.id} section={section} />)}</div>
  </Shell>;
}
