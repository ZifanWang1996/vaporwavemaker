import Series from "./Series";
import Image from "next/image";
import CoverEditor from "./CoverEditor";
import { Faq, Intro, Section, Shell } from "./PageParts";
import type { NativeRouteProps } from "./registry";

const photos: Record<string, { path: string; alt: string; credit: string; url: string }> = {
  example: { path: "/images/stage.jpg", alt: "Guitarist performing on stage beside a microphone", credit: "Brett Sayles", url: "https://www.pexels.com/photo/unrecognizable-guitarist-playing-on-stage-near-microphone-and-dj-8186275/" },
  "source-photo": { path: "/images/pavement.jpg", alt: "Street lights reflected on wet pavement", credit: "Mahmoud Nawawy", url: "https://www.pexels.com/photo/night-city-street-after-rain-11290329/" },
};

export default function HomePage({ content, ...props }: NativeRouteProps) {
  return <Shell {...props}>
    <Intro content={content} label="Cover proof desk" />
    <CoverEditor chooseLabel={content.ctas?.[0]?.label ?? "Choose a photo"} />
    <div className="editor-guide">{content.sections?.map(section => {
      const photo = photos[section.id];
      return <Section key={section.id} section={section}>
        {photo && <figure className="guide-photo"><Image src={photo.path} alt={photo.alt} width={680} height={380} unoptimized /><figcaption>Photo: <a href={photo.url}>{photo.credit} via Pexels</a>{section.id === "example" && <> · <a href={photo.path} download="stage.jpg">Download the example photo</a></>}</figcaption></figure>}
        {section.id === "small-cover" && <p><a href="#photo">Return to the cover editor</a> and choose Thumbnail proof after loading a photo. You can switch back to full size without exporting another file.</p>}
        {section.id === "series" && <Series />}
      </Section>;
    })}</div>
    <Faq faq={content.faq} />
  </Shell>;
}
