import {useLayoutEffect} from 'react';
import {useLocation} from 'react-router-dom';
import {moduleRouteKey,resetContentScroll} from './route-scroll.js';
export function RouteScroll(){
 const {pathname,search}=useLocation(),key=moduleRouteKey(pathname,search);
 useLayoutEffect(()=>{const previous=window.history.scrollRestoration;window.history.scrollRestoration='manual';return()=>{window.history.scrollRestoration=previous;};},[]);
 useLayoutEffect(()=>{resetContentScroll(window,document);},[key]);
 return null;
}
// Also handle non-URL module tabs, and remounts that occur after Suspense resolves.
export function useModuleScroll(moduleKey){useLayoutEffect(()=>{resetContentScroll(window,document);},[moduleKey]);}
const navPositions=new Map();
export function useSidebarPosition(navRef,workspace,active,expanded){
 useLayoutEffect(()=>{const nav=navRef.current;if(!nav)return;nav.scrollTop=navPositions.get(workspace)||0;const record=()=>{navPositions.set(workspace,nav.scrollTop);if(navPositions.size>30)navPositions.delete(navPositions.keys().next().value);};nav.addEventListener('scroll',record,{passive:true});return()=>{record();nav.removeEventListener('scroll',record);};},[navRef,workspace]);
 useLayoutEffect(()=>{const nav=navRef.current,selected=nav?.querySelector('[aria-current="page"]');if(!nav||!selected||!selected.getClientRects().length)return;const box=nav.getBoundingClientRect(),item=selected.getBoundingClientRect();if(item.bottom>box.bottom)nav.scrollTop+=item.bottom-box.bottom+8;else if(item.top<box.top)nav.scrollTop-=box.top-item.top+8;},[navRef,workspace,active,expanded]);
}
