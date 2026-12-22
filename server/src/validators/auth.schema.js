import { z } from 'zod';
import { ACCEPTED_REGISTER_ROLES, VILLAGE_ROLES, normaliseRole } from '../core/roles.js';

export const phoneSchema = z.string().trim().transform((val) => {
  const digits = val.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }
  if (val.startsWith('+') && digits.length >= 10) {
    return `+${digits}`;
  }
  return val;
}).refine((val) => /^\+91[6-9]\d{9}$/.test(val), {
  message: 'Valid 10-digit Indian mobile number required'
});

// The password of a village user, a Gram Sabha or a buyer is a 6-digit PIN (the API field keeps the
// name `password`). Back-office accounts are seeded with a stronger password and only log in.
export const passwordSchema = z.string()
  .regex(/^\d{6}$/, 'PIN must be exactly 6 digits');

export const registerSchema = z.object({
  role: z.enum(ACCEPTED_REGISTER_ROLES).transform(normaliseRole),
  name: z.string().min(2, 'Name is required').trim(),
  phone: phoneSchema,
  password: z.string(), // checked below: the rule depends on the role
  language: z.enum(['en', 'hi', 'mr']).default('en'),
  // Role specific fields
  village: z.string().trim().optional(),
  taluka: z.string().trim().optional(),
  district: z.string().trim().optional(),
  state: z.string().trim().optional(),
  pincode: z.string().trim().regex(/^\d{6}$/, 'PIN code must be 6 digits').optional().or(z.literal('')),
  address: z.string().trim().optional(),
  buyerType: z.enum(['Person', 'Business']).optional(),
  contactPerson: z.string().trim().optional(),
  cfrDetail: z.string().trim().optional(),
  gramSabhaId: z.string().trim().optional(),
  businessName: z.string().trim().optional(),
  city: z.string().trim().optional(),
  email: z.string().email('Invalid email address').trim().optional().or(z.literal(''))
}).superRefine((data, ctx) => {
  const longOk = data.role === 'buyer' && data.password.length >= 8 && data.password.length <= 72;
  if (!longOk && !passwordSchema.safeParse(data.password).success) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['password'],
      message: data.role === 'buyer' ? 'Password must be at least 8 characters' : 'PIN must be exactly 6 digits'
    });
  }
  if (data.role === 'gramsabha') {
    if (!data.village || !data.taluka) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['village'],
        message: 'Village and taluka are required for Gram Sabha registration'
      });
    }
  }
  if (data.role === 'villager' || data.role === 'cfrholder') {
    if (!data.village) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['village'],
        message: 'Village is required for CFR holder registration'
      });
    }
  }
  if (VILLAGE_ROLES.includes(data.role) && data.district) {
    if (data.district.trim().toLowerCase() !== 'nashik') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['village'],
        message: 'Only Nashik pilot villages are eligible during prototype phase'
      });
    }
  }
});

export const loginSchema = z.object({
  // Mobile number or email address. The field keeps the name `phone` so older app builds still work.
  phone: z.union([z.string().trim().toLowerCase().email(), phoneSchema], { errorMap: () => ({ message: 'Enter your mobile number or email' }) }),
  password: z.string().min(1, 'Password is required')
});

export const updateProfileSchema = z.object({
  name: z.string().min(2).trim().optional(),
  email: z.string().email().trim().optional().or(z.literal('')),
  businessName: z.string().trim().optional(),
  city: z.string().trim().optional(),
  language: z.enum(['en', 'hi', 'mr']).optional()
});
