import mongoose, { Schema, Document } from 'mongoose';
import { SERVICE_IDS } from '../../src/data/services';

type ServiceId = (typeof SERVICE_IDS)[number];

export type AppointmentStatus = 'available' | 'booked' | 'cancelled' | 'blocked' | 'pending';

export interface IAppointment extends Document {
  service: ServiceId;
  duration: number;
  customerEmail: string;
  phoneNumber: string;
  firstName: string;
  lastName: string;
  date: Date;
  status: AppointmentStatus;
  employeeId?: string;
  notes?: string;
  smsConfirmationCode?: string;
  smsConfirmationExpiresAt?: Date;
  smsConfirmedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const AppointmentSchema = new Schema<IAppointment>(
  {
    service: {
      type: String,
      required: true,
      enum: SERVICE_IDS,
    },
    duration: {
      type: Number,
      required: true,
    },
    customerEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    phoneNumber: {
      type: String,
      required: true,
      trim: true,
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    date: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      required: true,
      enum: ['available', 'booked', 'cancelled', 'blocked', 'pending'],
      default: 'booked',
    },
    employeeId: {
      type: String,
      default: 'default',
      index: true,
    },
    notes: {
      type: String,
      required: false,
      trim: true,
    },
    smsConfirmationCode: {
      type: String,
      required: false,
      select: false,
    },
    smsConfirmationExpiresAt: {
      type: Date,
      required: false,
    },
    smsConfirmedAt: {
      type: Date,
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient queries
AppointmentSchema.index({ date: 1, status: 1 });

// Export model - check if already compiled, otherwise create new
const Appointment: mongoose.Model<IAppointment> = 
  mongoose.models.Appointment || mongoose.model<IAppointment>('Appointment', AppointmentSchema);

export { Appointment };
export default Appointment;
