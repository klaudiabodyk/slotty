import type { Service } from '../data/services';

export type Appointment = {
  _id: string;
  service: Service['id'];
  duration: number;
  customerEmail: string;
  phoneNumber: string;
  firstName: string;
  lastName: string;
  date: string | Date;
  status: 'available' | 'booked' | 'cancelled' | 'blocked' | 'pending';
  employeeId?: string;
  notes?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
};
