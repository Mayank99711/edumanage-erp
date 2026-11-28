import { useEffect, useRef, useState } from 'react';
import { advanceNavbar, initialNavbarState } from '../model/navbar-scroll-state.js';

// One listener per mounted public header. No document-wide side effects.
export function useScrollNavbar(routeKey, locked = false) {
  const state = useRef(initialNavbarState());
  const [view, setView] = useState({ hidden: false, atTop: true });
  useEffect(() => {
    let frame = null;
    const position = () => Math.max(0, Math.min(window.scrollY,
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight)));
    function publish(next) {
      state.current = next;
      setView(old => old.hidden === next.hidden && old.atTop === next.atTop
        ? old : { hidden: next.hidden, atTop: next.atTop });
    }
    function reset() { publish(initialNavbarState(position())); }
    function update() { frame = null; publish(advanceNavbar(state.current, position(), locked)); }
    function onScroll() { if (frame === null) frame = window.requestAnimationFrame(update); }
    reset();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pageshow', reset);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pageshow', reset);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, [routeKey, locked]);
  return { hidden: !locked && view.hidden, atTop: view.atTop };
}
