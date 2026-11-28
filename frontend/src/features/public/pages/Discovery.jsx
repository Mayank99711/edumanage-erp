import { PageHero } from "../components/Visuals";
import { useSearchParams } from "react-router-dom";
import { usePublic } from "../hooks/usePublic.js";
import { Result } from "../components/PublicResult";
import { Filters } from "../components/DiscoveryFilters";
import { Cards } from "../components/InstitutionCards";

export function Discovery(){const [params,setParams]=useSearchParams();const taxonomy=usePublic('/public/taxonomy');const state=usePublic('/public/institutes?'+params.toString());const page=Number(params.get('page')||1);return <><PageHero title="Find your ideal institution" description="Explore published schools, colleges and training institutes by location and academic pathway."/><Result state={taxonomy} empty="Institution filters are not configured yet.">{types=><Filters key={params.toString()} params={params} setParams={setParams} types={types}/>}</Result><section className="ep-section"><h2>Matching institutions</h2>{state.meta&&<p className="ep-muted">{state.meta.total} matching institutions</p>}<Result state={state} empty="No matching institutions. Try another location or category.">{items=><Cards items={items}/>}</Result></section>{state.meta&&<div className="d-flex gap-3 align-items-center"><button className="btn btn-outline-primary" disabled={page<=1} onClick={()=>setParams(p=>{const n=new URLSearchParams(p);n.set('page',page-1);return n;})}>Previous</button><span>Page {page}</span><button className="btn btn-outline-primary" disabled={page*state.meta.limit>=state.meta.total} onClick={()=>setParams(p=>{const n=new URLSearchParams(p);n.set('page',page+1);return n;})}>Next</button></div>}</>}

export { usePublic } from "../hooks/usePublic.js";

export { Result } from "../components/PublicResult";

export { Cards } from "../components/InstitutionCards";

export { Institute } from "./Institute";
