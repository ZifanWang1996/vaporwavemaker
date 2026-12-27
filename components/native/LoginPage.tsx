import GoogleSignIn from "./GoogleSignIn";
import CoverEditor from "./CoverEditor";
import PaymentNotice from "./PaymentNotice";
import { Intro, Section, Shell } from "./PageParts";
import type { NativeRouteProps } from "./registry";

export default function LoginPage(props: NativeRouteProps) {
  const { content } = props;
  return <Shell {...props}>
    <Intro content={content} label="Series account" />
    <PaymentNotice page="login" />
    <div className="panel account-panel"><GoogleSignIn /><p>You don’t need an account to make a cover. Free editing and PNG export stay on your device.</p></div>
    <CoverEditor chooseLabel="Choose a photo" />
    <div className="service-copy">{content.sections.map(section => <Section key={section.id} section={section} />)}</div>
  </Shell>;
}
