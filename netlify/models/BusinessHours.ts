import mongoose, { Schema, Document } from 'mongoose';

export type WeeklyBusinessHour = {
  dayOfWeek: number; // 0 (Sunday) - 6 (Saturday)
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  isClosed?: boolean;
  weekOfMonth?: number; // 1-5 (tydzień miesiąca, undefined = wszystkie tygodnie)
};

export interface IBusinessHours extends Document {
  key: string;
  weeklyHours: WeeklyBusinessHour[];
  createdAt?: Date;
  updatedAt?: Date;
}

const WeeklyBusinessHourSchema = new Schema<WeeklyBusinessHour>(
  {
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    isClosed: { type: Boolean, default: false },
    weekOfMonth: { type: Number, min: 1, max: 5 },
  },
  { _id: false }
);

const BusinessHoursSchema = new Schema<IBusinessHours>(
  {
    key: { type: String, required: true, unique: true },
    weeklyHours: { type: [WeeklyBusinessHourSchema], default: [] },
  },
  { timestamps: true }
);

const BusinessHours: mongoose.Model<IBusinessHours> =
  mongoose.models.BusinessHours ||
  mongoose.model<IBusinessHours>('BusinessHours', BusinessHoursSchema);

export { BusinessHours };
export default BusinessHours;
