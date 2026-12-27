import { z } from 'zod';

export const dispatchSchema = z.object({
  courier: z.enum(['dtdc', 'speed_post']),
  trackingNumber: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{8,20}$/, 'Enter the tracking number printed on the courier receipt')
});
