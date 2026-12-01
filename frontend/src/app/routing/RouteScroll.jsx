import {useLayoutEffect} from 'react';
import {useLocation} from 'react-router-dom';
import {moduleRouteKey,resetContentScroll,revealSidebarSelection} from './route-scroll.js';
export function RouteScroll(){
 const {pathname,search}=useLocation(),key=moduleRouteKey(pathname,search);
 useLayoutEffect(()=>{const previous=window.history.scrollRestoration;window.history.scrollRestoration='manual';return()=>{window.history.scrollRestoration=previous;};},[]);
 useLayoutEffect(()=>{resetContentScroll(window,document);},[key]);
 return null;
}
// Also handle non-URL module tabs, and remounts that occur after Suspense resolves.
export function useModuleScroll(moduleKey){useLayoutEffect(()=>{resetContentScroll(window,document);},[moduleKey]);}
const navPositions=new Map();
export function useSidebarPosition(navRef,workspace,active){
 useLayoutEffect(()=>{const nav=navRef.current;if(!nav)return;nav.scrollTop=navPositions.get(workspace)||0;const record=()=>{navPositions.set(workspace,nav.scrollTop);if(navPositions.size>30)navPositions.delete(navPositions.keys().next().value);};nav.addEventListener('scroll',record,{passive:true});return()=>{record();nav.removeEventListener('scroll',record);};},[navRef,workspace]);
 // Reveal the selected route only on route changes, never on dropdown expansion.
 useLayoutEffect(()=>{revealSidebarSelection(navRef.current);},[navRef,workspace,active]);
}
