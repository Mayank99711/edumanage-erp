// Shared public header scroll direction; no dashboard styles are affected.
const root = document.documentElement;
let previous = Math.max(0, window.scrollY);
let frame = 0;
function update() {
  frame = 0;
  const current = Math.max(0, window.scrollY);
  if (current <= 24 || current < previous) root.dataset.navHidden = 'false';
  else if (current > previous) root.dataset.navHidden = 'true';
  previous = current;
}
function onScroll() { if (!frame) frame = window.requestAnimationFrame(update); }
function reset() { previous = Math.max(0, window.scrollY); root.dataset.navHidden = 'false'; }
reset();
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('pageshow', reset);
window.addEventListener('popstate', reset);
if (import.meta.hot) import.meta.hot.dispose(() => {
  window.removeEventListener('scroll', onScroll);
  window.removeEventListener('pageshow', reset);
  window.removeEventListener('popstate', reset);
  if (frame) window.cancelAnimationFrame(frame);
  delete root.dataset.navHidden;
});
