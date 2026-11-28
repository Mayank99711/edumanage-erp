import { GraduationCap, ArrowUpRight, ShieldCheck, BookOpen, Users } from "lucide-react";
import { Link } from "react-router-dom";

const platformLinks = [["Explore Institutes", "/explore"], ["About EduManage", "/about"], ["Portal login", "/login"]];
const resourceLinks = [["Contact information", "/contact"], ["Forgot password", "/forgot-password"], ["Service status", "/status"]];
function FooterLinks({ title, links }) {
  return <div><h3 className="mb-5 text-sm font-semibold uppercase tracking-wider text-white">{title}</h3><ul className="space-y-3">{links.map(([label,path])=><li key={path}><Link to={path} className="inline-flex items-center gap-2 text-sm text-slate-300 no-underline hover:text-blue-400">{label}<ArrowUpRight size={13} aria-hidden="true"/></Link></li>)}</ul></div>;
}
export default function MainFooter() {
  return <footer className="bg-slate-950 text-slate-300"><div className="mx-auto max-w-7xl px-6 pt-12 sm:px-8 lg:px-10">
    <div className="grid grid-cols-1 gap-9 border-b border-white/10 pb-10 sm:grid-cols-2 lg:grid-cols-4">
      <div><Link to="/" className="inline-flex items-center gap-3 no-underline"><span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-600 text-white"><GraduationCap size={25}/></span><div><strong className="text-xl text-white">Edu<span className="text-blue-400">Manage</span></strong><span className="block text-[10px] uppercase tracking-widest text-slate-400">Education Management</span></div></Link><p className="mt-5 text-sm leading-7 text-slate-300">Connecting learners and institutions through a shared education discovery platform.</p><span className="inline-flex items-center gap-2 text-xs text-teal-300"><ShieldCheck size={16}/> Built for modern education</span></div>
      <FooterLinks title="Platform" links={platformLinks}/><FooterLinks title="Resources" links={resourceLinks}/>
      <div><h3 className="mb-5 text-sm font-semibold uppercase tracking-wider text-white">Get in touch</h3><p className="text-sm leading-6 text-slate-300">For institution-specific questions, visit the published institution profile and its contact section.</p><Link to="/contact" className="inline-flex items-center gap-2 text-sm text-blue-300 no-underline">Contact information <ArrowUpRight size={15}/></Link></div>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 py-7"><div><h3 className="flex items-center gap-2 text-base font-semibold text-white"><BookOpen size={18} className="text-blue-400"/> Find your learning pathway</h3><p className="mb-0 text-sm text-slate-300">Browse published academic profiles and admission information.</p></div><Link to="/explore" className="ep-button">Explore institutes <ArrowUpRight size={16}/></Link></div>
    <div className="flex flex-wrap items-center justify-between gap-4 py-6 text-xs text-slate-400"><span>© {new Date().getFullYear()} EduManage.</span><span className="inline-flex items-center gap-2"><Users size={15}/> Empowering education together</span></div>
  </div></footer>;
}
