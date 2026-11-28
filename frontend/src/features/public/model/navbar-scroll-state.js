// Accumulate movement in one direction before hiding/revealing a header.
export const TOP_ZONE = 24;
export const HIDE_DISTANCE = 12;
export const SHOW_DISTANCE = 6;
export function initialNavbarState(y = 0) {
  const position = Math.max(0, y);
  return { position, direction: 0, distance: 0, hidden: false, atTop: position <= TOP_ZONE };
}
export function advanceNavbar(state, y, locked = false) {
  const position = Math.max(0, y);
  if (locked || position <= TOP_ZONE) return initialNavbarState(position);
  const delta = position - state.position;
  if (!delta) return state;
  const direction = Math.sign(delta);
  const distance = (direction === state.direction ? state.distance : 0) + Math.abs(delta);
  const hidden = direction > 0 && distance >= HIDE_DISTANCE ? true
    : direction < 0 && distance >= SHOW_DISTANCE ? false : state.hidden;
  return { position, direction, distance, hidden, atTop: false };
}
