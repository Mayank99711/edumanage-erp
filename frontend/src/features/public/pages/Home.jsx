import { VisualCard } from '../components/Visuals';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, ArrowRight, Compass, ShieldCheck, BookOpen, ChevronDown } from 'lucide-react';
import { usePublic } from "../hooks/usePublic.js";
import { Result } from "../components/PublicResult";
import { Cards } from "../components/InstitutionCards";
import { Button } from '../../../components/ui/button';
import '../styles/home-cinematic.css';

const journey = [
  [Compass, 'Discover', 'Search published institutions by name, location and academic pathway.'],
  [BookOpen, 'Explore', 'Compare published profiles and review available academic information.'],
  [ShieldCheck, 'Choose', 'Visit the institution website and check its admission information.'],
];
const faqs = [
  ['Why are some institutions not listed?', 'Only approved and published institutions appear in discovery.'],
  ['How can I find a school or coaching institute?', 'Use the institution name, location and category filters on the Explore Institutes page. Available institution types and categories are maintained on the platform.'],
  ['How do I apply for admission?', 'Open an institution profile, visit its Admissions section and select Apply for admission. The institution reviews your submitted application.'],
  ['Can I log in immediately after applying?', 'Submitting an application does not grant portal access. Enrollment approval and authorized account activation are required.'],
  ['Where can I find institution contact details?', 'Open the institution profile and visit its Contact section to see the information it has published.'],
];
function SectionHeading({kicker,title,description,action}) {
  return <div className="release-section-heading"><div>{kicker&&<p className="release-kicker">{kicker}</p>}<h2>{title}</h2>{description&&<p>{description}</p>}</div>{action}</div>;
}
export function Home() {
  const navigate=useNavigate();
  const taxonomy=usePublic('/public/taxonomy');
  const featured=usePublic('/public/institutes?featured=true&limit=3');
  const recent=usePublic('/public/institutes?limit=6');
  function search(e) {
    e.preventDefault();
    const params=new URLSearchParams();
    for(const [k,v] of new FormData(e.currentTarget)) if(String(v).trim()) params.set(k,String(v).trim());
    navigate('/explore'+(params.size?'?'+params.toString():''));
  }
  return <>
    <section className="cinema-hero text-white">
      <div className="cinema-photo" aria-hidden="true"/><div className="cinema-shade" aria-hidden="true"/>
      <div className="cinema-content mx-auto max-w-[1440px] px-5 lg:px-12">
        <span className="cinema-badge"><span/> Your future starts here</span>
        <h1>Unlock Your<br/><span>Academic Journey</span></h1>
        <p className="cinema-copy">Discover schools, colleges, coaching centres and educational institutions. Find the right pathway for your future.</p>
        <form onSubmit={search} className="cinema-search">
          <label><Search size={19}/><input name="q" aria-label="Institution name" maxLength={100} placeholder="Search institutions"/></label>
          <label><MapPin size={19}/><input name="location" aria-label="Location" maxLength={100} placeholder="Location"/></label>
          <label><select name="category" aria-label="Category"><option value="">All categories</option>{taxonomy.data?.filter(t=>t.categories.length>0).map(t=><optgroup key={t.slug} label={t.name}>{t.categories.flatMap(c=>[<option key={c.slug} value={c.slug}>{c.name}</option>,...c.children.map(s=><option key={s.slug} value={s.slug}>{c.name} — {s.name}</option>)])}</optgroup>)}</select></label>
          <Button type="submit" className="h-12 whitespace-nowrap">Search now <ArrowRight size={16}/></Button>
        </form>
        {taxonomy.data?.length>0&&<div className="mt-7 flex flex-wrap items-center gap-2 text-sm"><span className="text-slate-300">Explore:</span>{taxonomy.data.map(t=><Link key={t.slug} className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-white no-underline" to={'/categories/'+encodeURIComponent(t.slug)}>{t.name}</Link>)}</div>}
      </div>
    </section>
    <div className="release-home-content">
      <section><SectionHeading kicker="Find your pathway" title="Explore by institution type" description="Choose the type of institution that matches your learning goals." action={<Link to="/explore" className="font-semibold text-blue-700">Browse institutions <ArrowRight size={16} className="inline"/></Link>}/>
        <Result state={taxonomy} empty="Institution categories will appear here once published.">{types=><div className="ep-grid">{types.map(t=><VisualCard key={t.slug} type={t.slug} title={t.name} description={t.categories.length?`${t.categories.length} ${t.categories.length===1?'category':'categories'} available`:'Explore published institutions'} to={'/categories/'+encodeURIComponent(t.slug)}/>)}</div>}</Result>
      </section>
      {(featured.loading||featured.error||featured.data?.length>0)&&<section><SectionHeading title="Featured institutions"/><Result state={featured}>{items=><Cards items={items}/>}</Result></section>}
      <section><SectionHeading title="Recently added" description="Discover the latest published institutions." action={<Link to="/explore" className="font-semibold text-blue-700">View all institutions <ArrowRight size={16} className="inline"/></Link>}/><Result state={recent}>{items=><Cards items={items}/>}</Result></section>
      <section id="about" className="release-journey"><SectionHeading kicker="Three simple steps" title="Your learning journey"/><div className="release-journey-grid">{journey.map(([Icon,title,copy])=><article className="release-journey-item" key={title}><span className="release-journey-icon"><Icon size={22}/></span><h3>{title}</h3><p>{copy}</p></article>)}</div></section>
      <section id="faq"><SectionHeading title="Frequently asked questions" description="Find answers about discovery, admission and portal access."/><div className="release-faq">{faqs.map(([question,answer])=><details key={question}><summary>{question}<ChevronDown size={18} aria-hidden="true"/></summary><p>{answer}</p></details>)}</div></section>
      <section className="release-home-cta"><div><h2>Find your next academic opportunity</h2><p>Explore published institutions and their admission information.</p></div><Link to="/explore" className="ep-button">Explore institutes <ArrowRight size={18}/></Link></section>
    </div>
  </>;
}
