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
