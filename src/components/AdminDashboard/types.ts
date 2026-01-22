export type BusinessHour = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isClosed?: boolean;
};

export type BreakTime = {
  startTime: string;
  endTime: string;
};
