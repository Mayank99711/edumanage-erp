import { Link, useParams } from "react-router-dom";
import { usePublic } from "../hooks/usePublic.js";
import { Result } from "../components/PublicResult";

export function Institute(){const {slug}=useParams();const state=usePublic('/public/institutes/'+encodeURIComponent(slug));return <><Link to="/explore">← Explore institutes</Link><Result state={state}>{i=><><section className="hero my-4"><span className="eyebrow">{i.type.name}</span><h1>{i.name}</h1><p>{i.location}</p><p className="lead">{i.description}</p></section>{i.sections.map((s,n)=><section key={n} className="panel mb-3"><h2>{s.title}</h2><p style={{whiteSpace:'pre-wrap'}}>{s.content}</p></section>)}{!i.sections.length&&<p>No additional public information has been published.</p>}</>}</Result></>}
