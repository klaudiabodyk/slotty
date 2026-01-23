export type BusinessHour = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isClosed?: boolean;
  weekOfMonth?: number; // 1-5 (tydzień miesiąca)
};

export type BreakTime = {
  startTime: string;
  endTime: string;
};
