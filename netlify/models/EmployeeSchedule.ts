import mongoose, { Schema, Document } from 'mongoose';

export type ScheduleBreak = {
  startTime: string; // HH:mm
  endTime: string; // HH:mm
};

export interface IEmployeeSchedule extends Document {
  employeeId: string;
  date: string; // YYYY-MM-DD (local date)
  startTime: string;
  endTime: string;
  status: 'working' | 'off';
  breaks: ScheduleBreak[];
  createdAt?: Date;
  updatedAt?: Date;
}

const ScheduleBreakSchema = new Schema<ScheduleBreak>(
  {
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
  },
  { _id: false }
);

const EmployeeScheduleSchema = new Schema<IEmployeeSchedule>(
  {
    employeeId: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    status: { type: String, enum: ['working', 'off'], default: 'working' },
    breaks: { type: [ScheduleBreakSchema], default: [] },
  },
  { timestamps: true }
);

EmployeeScheduleSchema.index({ employeeId: 1, date: 1 }, { unique: true });

const EmployeeSchedule: mongoose.Model<IEmployeeSchedule> =
  mongoose.models.EmployeeSchedule ||
  mongoose.model<IEmployeeSchedule>('EmployeeSchedule', EmployeeScheduleSchema);

export { EmployeeSchedule };
export default EmployeeSchedule;
