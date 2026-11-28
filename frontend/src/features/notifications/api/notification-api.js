import { api } from '../../../api/client';

export function notificationBase(instituteId, platform = false) {
  return platform ? '/platform/notifications' : instituteId ? `/institutes/${encodeURIComponent(instituteId)}/notifications` : null;
}
export async function fetchNotifications(base, signal) {
  const response = await api.get(base, { signal, timeout: 15000 });
  return response.data.data;
}
export async function markNotificationsRead(base, keys) {
  const response = await api.post(base + '/read', { keys }, { timeout: 15000 });
  return response.data.data;
}
