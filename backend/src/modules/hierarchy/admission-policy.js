// Admissions target a genuine placement, not a lesson, lab or personal-name node.
// Server is the authority; the public form consumes this definition.
export const admissionPlacements = Object.freeze({
  'professional-institute': 'Semester',
  'technical-vocational-institute': 'Semester',
  'skill-development-centre': 'Training Batch',
  'computer-it-institute': 'Batch',
  'language-institute': 'Batch',
  'arts-cultural-academy': 'Batch',
  'sports-academy': 'Team / Batch',
  'research-institute': 'Project',
  'distance-online-learning-centre': 'Online Class / Study Group',
});
export function admissionPlacement(definition) {
  const kind = admissionPlacements[definition?.slug];
  if (!kind || !definition.levels?.includes(kind)) return null;
  return {kind, levels: definition.levels.slice(0, definition.levels.indexOf(kind) + 1)};
}
// Existing applications retain their original placement. Never silently grant a wider scope.
export function canReviewPlacement(definition, kind) {
  const placement = admissionPlacement(definition);
  return !!placement && (kind === placement.kind || (definition.slug !== 'research-institute' && kind === definition.levels.at(-1)));
}
