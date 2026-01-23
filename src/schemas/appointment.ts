import { z } from 'zod';
import { SERVICES, SERVICE_IDS } from '../data/services';

const serviceIds = SERVICE_IDS as [string, ...string[]];

export const appointmentSchema = z.object({
  service: z.enum(serviceIds, {
    message: 'Invalid service.',
  }),
  duration: z.number().positive('Duration must be a positive number (minutes)'),
  customerEmail: z.string().email('Invalid email address'),
  phoneNumber: z.string().min(1, 'Phone number is required'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  date: z.string().or(z.date()).transform((val) => new Date(val)),
  employeeId: z.string().optional(),
  status: z.enum(['available', 'booked', 'cancelled', 'blocked', 'pending']).optional(),
  notes: z.string().optional(),
  requireSmsConfirmation: z.boolean().optional(),
}).superRefine((data, ctx) => {
  const service = SERVICES.find((item) => item.id === data.service);
  if (!service) {
    return;
  }
  if (data.duration !== service.duration) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['duration'],
      message: 'Duration does not match selected service',
    });
  }
});

export type AppointmentInput = z.infer<typeof appointmentSchema>;
