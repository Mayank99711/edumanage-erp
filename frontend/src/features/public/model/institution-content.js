export const pageDetails = {
  about: ['About','Get to know our institution, mission and educational approach.'],
  academics: ['Academics','Explore the academic programs and learning pathways available.'],
  faculty: ['Faculty','Meet the educators and academic team introduced by the institution.'],
  admissions: ['Admissions','Discover available programs and submit an application for review.'],
  facilities: ['Facilities','Explore the learning spaces and student resources shared by the institution.'],
  gallery: ['Gallery','View photographs published by the institution.'],
  contact: ['Contact','Find location and published contact details.'],
};
const aliases={home:['home'],about:['about','overview','mission','vision','history'],academics:['academics','academic','curriculum','programs','courses'],faculty:['faculty','teachers','educators'],admissions:['admissions','admission','enrollment'],facilities:['facilities','facility','infrastructure','campus'],gallery:['gallery','photos','photographs'],contact:['contact','contact us','get in touch']};
export function sectionPage(title=''){
 const prefix=title.split(':')[0].trim().toLowerCase();
 return Object.keys(aliases).find(page=>aliases[page].some(alias=>prefix===alias||prefix.startsWith(alias+' ')))||null;
}
export function sectionHeading(title){const n=title.indexOf(':');return n>=0&&sectionPage(title)?title.slice(n+1).trim()||title:title;}
export function galleryImages(content=''){
 return content.split(/\r?\n/).flatMap(line=>{const [raw,...rest]=line.split('|');const caption=rest.join('|').trim();try{const u=new URL(raw.trim());if(u.protocol==='https:'&&u.hostname==='res.cloudinary.com'&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/[a-zA-Z0-9_-]+\/image\/upload\/.+/.test(u.pathname)&&caption)return [{url:u.href,caption}];}catch{}return [];}).slice(0,20);
}
export function publicPrograms(options){
 const sessions=new Map((options?.sessions||[]).map(s=>[s.id,s.name]));
 return [...(options?.classes||[]).filter(c=>sessions.has(c.sessionId)).map(c=>({key:'class:'+c.id,name:c.name,detail:sessions.get(c.sessionId),type:'School class'})),...(options?.courses||[]).filter(()=>sessions.size>0).map(c=>({key:'course:'+c.id,name:c.name,detail:c.durationDays?`${c.durationDays} days`:'',type:'Course'})),...(options?.collegeSemesters||[]).filter(c=>sessions.has(c.sessionId)).map(c=>({key:'college:'+c.id,name:c.degree.name,detail:sessions.get(c.sessionId),type:`Semester ${c.number}`}))];
}
// Only explicit, published contact lines become actionable links.
export function contactLines(content=''){
 return content.split(/\r?\n/).map(line=>{const email=/^email\s*:\s*([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})\s*$/i.exec(line);if(email)return {text:line,href:'mailto:'+email[1]};const phone=/^phone\s*:\s*(\+?[0-9 ()-]{7,25})\s*$/i.exec(line);if(phone){const value=phone[1].replace(/[ ()-]/g,'');if(/^\+?\d{7,15}$/.test(value))return {text:line,href:'tel:'+value};}return {text:line};});
}

// Local, generic education visuals; never institution-specific claims or stored content.
export const galleryPreview = Object.freeze([
 Object.freeze({url:'/images/pathways/school.svg',caption:'Educational campus illustration'}),
 Object.freeze({url:'/images/pathways/computer.svg',caption:'Digital learning illustration'}),
 Object.freeze({url:'/images/graduation-hero.jpg',caption:'Graduation — illustrative photograph'}),
]);
export function galleryDisplayMode(sections=[]){
 return sections.some(section=>galleryImages(section.content).length>0)?'published':'preview';
}

export function institutionCover(sections=[]){
 for(const section of sections){if(sectionPage(section.title)==='home'&&section.published!==false){const photos=galleryImages(section.content);if(photos.length===1)return photos[0];}}
 return null;
}
