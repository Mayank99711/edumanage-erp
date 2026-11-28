import { api } from '../../../api/client';

export async function fetchPublicResource(path, signal) {
  const response = await api.get(path, { signal });
  return { data: response.data.data, meta: response.data.meta };
}
