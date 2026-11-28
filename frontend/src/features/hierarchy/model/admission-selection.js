// Only paths that actually reach an eligible admission placement can be selected.
export function admissionPaths(nodes, levels) {
  const byId = new Map(nodes.filter(n => n.active !== false).map(n => [n.id, n]));
  if (!levels?.length) return [];
  return [...byId.values()].filter(n => n.kind === levels.at(-1)).map(n => {
    const path = [n], seen = new Set([n.id]);
    while (path[0].parentId) {
      const parent = byId.get(path[0].parentId);
      if (!parent || seen.has(parent.id)) return null;
      seen.add(parent.id); path.unshift(parent);
    }
    return path.length === levels.length && path.every((node, i) => node.kind === levels[i]) ? path : null;
  }).filter(Boolean);
}
export function levelOptions(paths, selection, depth) {
  return [...new Map(paths.filter(p => selection.slice(0, depth).every((id, i) => p[i]?.id === id) && selection.length >= depth).map(p => [p[depth].id, p[depth]])).values()];
}
export function changeSelection(selection, depth, value) { return value ? [...selection.slice(0, depth), value] : selection.slice(0, depth); }
export function selectedPlacement(paths, selection) { return paths.find(p => p.length === selection.length && p.every((n, i) => n.id === selection[i]))?.at(-1) || null; }
