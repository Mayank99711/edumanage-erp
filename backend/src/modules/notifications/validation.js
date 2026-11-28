import { z } from 'zod';
import { FEED_LIMIT } from './feed.js';
export const notificationReadSchema = z.object({ keys: z.array(z.string().regex(/^[a-f0-9]{64}$/)).min(1).max(FEED_LIMIT) }).strict();
