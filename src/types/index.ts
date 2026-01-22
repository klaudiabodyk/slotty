import type { Service } from '../data/services';

export type Appointment = {
  _id: string;
  service: Service['id'];
  duration: number;
  customerEmail: string;
  date: string | Date;
  status: 'available' | 'booked' | 'cancelled' | 'blocked';
  employeeId?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
};
