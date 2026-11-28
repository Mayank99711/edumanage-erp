import { pathwayImage } from "./Visuals";
import { ArrowRight, MapPin } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

export function InstituteCardPhoto({institution:i}){const [failed,setFailed]=useState(false);const photo=i.coverImage&&!failed?i.coverImage:null;return <><img src={photo?photo.url:pathwayImage(i.type.slug)} alt={photo?photo.caption:""} loading="lazy" width="800" height="480" onError={()=>setFailed(true)}/></>}

export function Cards({items}){
 return <div className="market-grid">{items.map(i=><article className="ep-institute" key={i.slug}><InstituteCardPhoto key={i.coverImage?.url||i.slug} institution={i}/><div><p className="release-art-note">{i.coverImage?"Institution cover photo (illustration if unavailable)":"Illustrative image"}</p><span className="release-card-label">{i.type.name}{i.category?.parent?' · '+i.category.parent.name:''}</span><h3>{i.name}</h3>{i.category&&<p>{i.category.name}</p>}{i.location&&<p className="release-card-meta"><MapPin size={16} aria-hidden="true"/>{i.location}</p>}{i.description&&<p>{i.description}</p>}<Link to={'/institute/'+encodeURIComponent(i.slug)} className="ep-button">Explore institution <ArrowRight size={16}/></Link></div></article>)}</div>;
}
