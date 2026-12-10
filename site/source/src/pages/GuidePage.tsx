import { Link } from "react-router-dom";
import { Accordion } from "../components/ui";
import { GUIDES } from "../guideData";
import { Notes, Part } from "./Guides";
import { GetApp, Top } from "./Inner";

const BGS = ["#4536CF", "#0B3F43", "#1D1547"];

/** One search guide page, built from src/guideData.ts. */
export default function GuidePage({ slug }: { slug: string }) {
  const g = GUIDES.find((x) => x.slug === slug)!;
  const i = GUIDES.indexOf(g);
  return (
    <>
      <Top crumb={g.crumb} title={g.h1} lead={g.lead} bg={BGS[i % BGS.length]} />
      {g.secs.map(([h, paras, items], n) => (
        <Part key={h} title={h} tint={n % 2 === 1}>
          {paras.map((t) => <p key={t}>{t}</p>)}
          {items.length > 0 && <ul className="list-disc space-y-2.5 pl-6 marker:text-indigo">{items.map((x) => <li key={x}>{x}</li>)}</ul>}
        </Part>
      ))}
      <Part title="Questions" tint={g.secs.length % 2 === 1}><Accordion items={g.faqs.map(([q, a]) => ({ q, a, group: "" }))} /></Part>
      <Part title="Keep reading">
        <p><Link to="/ethiopian-dating/" className="link">Ethiopian dating customs</Link>, <Link to="/meet-ethiopian-singles/" className="link">how to meet Ethiopian singles</Link>, <Link to="/dating-in-addis-ababa/" className="link">dating in Addis Ababa</Link> and <Link to="/safety-and-privacy/" className="link">safety tips</Link>.</p>
      </Part>
      <GetApp />
    </>
  );
}
