// Keep labels and counts based on returned records, not assumed class names.
export function sectionContext(record) {
  return {
    className: record?.academicClass?.name || "Class unavailable",
    sessionName: record?.academicClass?.session?.name || "Session unavailable",
    classCode: record?.academicClass?.code || "",
  };
}

export function sectionCapacity(record) {
  const count = record?._count?.studentEnrollments;
  const capacity = record?.capacity;
  return {
    enrolled: Number.isInteger(count) && count >= 0 ? count : null,
    capacity: Number.isInteger(capacity) && capacity > 0 ? capacity : null,
    overCapacity: Number.isInteger(count) && Number.isInteger(capacity) && capacity > 0 && count > capacity,
  };
}

export function sectionClassOptions(classes, sessions, sessionId = "", openOnly = false) {
  const byId = new Map(sessions.map(session => [session.id, session]));
  return classes.filter(record => !sessionId || record.sessionId === sessionId)
    .map(record => ({ ...record, session: byId.get(record.sessionId) }))
    .filter(record => !openOnly || (record.active && record.session?.active && !record.session.closed));
}

export function sectionClassLabel(record) {
  return `${record.name} (${record.code}) — ${record.session?.name || "Session unavailable"}`;
}

export function sectionListParams(sessionId, classId) {
  return { ...(sessionId ? { sessionId } : {}), ...(classId ? { classId } : {}) };
}
