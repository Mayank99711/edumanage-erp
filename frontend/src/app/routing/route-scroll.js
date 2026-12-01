export function moduleRouteKey(pathname,search='') {
 const params=new URLSearchParams(search);
 // Only actual navigation changes reset the page. Searching, sorting and paging do not.
 return JSON.stringify([pathname,...['view','tab','module'].map(k=>params.get(k)||'')]);
}
export function resetContentScroll(win,doc){
 win.scrollTo({top:0,left:0,behavior:'instant'});
 const scrolling=doc.scrollingElement;
 if(scrolling){scrolling.scrollTop=0;scrolling.scrollLeft=0;}
 for(const el of doc.querySelectorAll('[data-module-scroll]')){el.scrollTop=0;el.scrollLeft=0;}
}

export function revealSidebarSelection(nav){
 const selected=nav?.querySelector('[aria-current="page"]');
 if(!nav||!selected||!selected.getClientRects().length)return;
 const box=nav.getBoundingClientRect(),item=selected.getBoundingClientRect();
 if(item.bottom>box.bottom)nav.scrollTop+=item.bottom-box.bottom+8;
 else if(item.top<box.top)nav.scrollTop-=box.top-item.top+8;
}

// Dropdowns are independent so opening another group does not collapse rows above it.
export function toggleSidebarGroup(groups,id){return groups.includes(id)?groups.filter(g=>g!==id):[...groups,id];}
export function restoreSidebarPosition(nav,position){
 if(nav&&Number.isFinite(position))nav.scrollTop=Math.max(0,Math.min(position,nav.scrollHeight-nav.clientHeight));
}
