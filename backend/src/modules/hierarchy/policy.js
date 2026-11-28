import {HttpError} from '../../shared/errors.js';
export const SPECIALIZED=['professional-institute','technical-vocational-institute','skill-development-centre','computer-it-institute','language-institute','arts-cultural-academy','sports-academy','research-institute','distance-online-learning-centre'];
export const privateKinds=new Set(['Student','Research Scholar']);
export const fail=(message,code='HIERARCHY_INVALID',status=400)=>{throw new HttpError(status,code,message)};
export function validateEdge(levels,kind,parent){
 const depth=levels.indexOf(kind);
 if(depth<0||(!parent&&depth!==0)||(parent&&(!parent.active||depth!==levels.indexOf(parent.kind)+1||levels.indexOf(parent.kind)<0)))fail('Choose a valid parent and level for this institution.');
}
export function readableNodes(nodes,roots,{publicOnly=false}={}){
 const children=new Map();for(const n of nodes){if(!children.has(n.parentId))children.set(n.parentId,[]);children.get(n.parentId).push(n);}
 const visible=new Set();function visit(n){if(!n?.active||visible.has(n.id)||(publicOnly&&privateKinds.has(n.kind)))return;visible.add(n.id);for(const c of children.get(n.id)||[])visit(c);}
 for(const n of children.get(null)||[])visit(n);
 if(roots===null)return nodes.filter(n=>visible.has(n.id));
 const assigned=new Set();function subtree(n){if(!visible.has(n?.id)||assigned.has(n.id))return;assigned.add(n.id);for(const c of children.get(n.id)||[])subtree(c);}
 const byId=new Map(nodes.map(n=>[n.id,n]));for(const id of roots)subtree(byId.get(id));
 return nodes.filter(n=>assigned.has(n.id));
}
export function assertAssignment(role,membership,employee){
 if(!membership||membership.status!=='ACTIVE'||membership.user?.status!=='ACTIVE'||!membership.user?.emailVerifiedAt)fail('Select an active verified member.');
 if(role==='LEARNER'&&membership.role==='STUDENT')return;
 if(role==='INSTRUCTOR'&&['EMPLOYEE','TEACHER'].includes(membership.role)&&employee?.active&&(!employee.branchId||employee.branch?.active))return;
 fail('Membership role does not match this assignment.');
}
