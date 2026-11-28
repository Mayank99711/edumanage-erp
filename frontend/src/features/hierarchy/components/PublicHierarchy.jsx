import { lazy } from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { usePublic } from "../../public/hooks/usePublic.js";
import { Result } from "../../public/components/PublicResult";
import { HierarchyTree } from "./HierarchyTree";
import '../styles/specialized-admission.css';

export function PublicHierarchy({slug,base}){const state=usePublic('/public/hierarchy/'+encodeURIComponent(slug));return <section className="iw-subsection hier-public-tree"><h2>Academic structure</h2><Result state={state}>{data=><><div className="hier-levels">{data.levels.map(x=><span key={x}>{x}</span>)}</div><HierarchyTree nodes={data.nodes}/><Link className="iw-btn" to={base+'/specialized-apply'}>Apply for admission <ArrowRight size={16}/></Link></>}</Result></section>}

const NativeAdmission=lazy(()=>import('../../admissions/pages/PublicAdmission').then(m=>({default:m.PublicAdmission})));

export function AdmissionEntry(){const {slug}=useParams(),state=usePublic('/public/institutes/'+encodeURIComponent(slug));return <Result state={state}>{i=>i.specializedAcademics?<Navigate replace to={'/institute/'+encodeURIComponent(slug)+'/specialized-apply'}/>:<NativeAdmission/>}</Result>}

export { SpecializedApplication } from "../pages/SpecializedApplication";
