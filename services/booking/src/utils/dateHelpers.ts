import { addDays, addHours, addMinutes, format, isAfter, isBefore, isEqual, parse, startOfDay } from 'date-fns';

export const formatDate = (date: Date, formatStr: string = 'yyyy-MM-dd'): string => {
  return format(date, formatStr);
};

export const formatTime = (time: string): string => {
  const [hours, minutes] = time.split(':');
  const date = new Date();
  date.setHours(parseInt(hours), parseInt(minutes));
  return format(date, 'HH:mm');
};

export const parseDate = (dateStr: string, formatStr: string = 'yyyy-MM-dd'): Date => {
  return parse(dateStr, formatStr, new Date());
};

export const addDaysToDate = (date: Date, days: number): Date => {
  return addDays(date, days);
};

export const addHoursToDate = (date: Date, hours: number): Date => {
  return addHours(date, hours);
};

export const addMinutesToDate = (date: Date, minutes: number): Date => {
  return addMinutes(date, minutes);
};

export const isDateAfter = (date1: Date, date2: Date): boolean => {
  return isAfter(date1, date2);
};

export const isDateBefore = (date1: Date, date2: Date): boolean => {
  return isBefore(date1, date2);
};

export const isDateEqual = (date1: Date, date2: Date): boolean => {
  return isEqual(date1, date2);
};

export const getStartOfDay = (date: Date): Date => {
  return startOfDay(date);
};

export const isTimeSlotAvailable = (
  requestedStart: Date,
  requestedEnd: Date,
  existingBookings: Array<{ start: Date; end: Date }>
): boolean => {
  for (const booking of existingBookings) {
    if (
      (isAfter(requestedStart, booking.start) && isBefore(requestedStart, booking.end)) ||
      (isAfter(requestedEnd, booking.start) && isBefore(requestedEnd, booking.end)) ||
      (isBefore(requestedStart, booking.start) && isAfter(requestedEnd, booking.end)) ||
      isEqual(requestedStart, booking.start) ||
      isEqual(requestedEnd, booking.end)
    ) {
      return false;
    }
  }
  return true;
};

export const generateTimeSlots = (
  startTime: string,
  endTime: string,
  duration: number,
  bufferTime: number = 0
): string[] => {
  const slots: string[] = [];
  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);

  let currentDate = new Date();
  currentDate.setHours(startHour, startMinute, 0, 0);

  const endDate = new Date();
  endDate.setHours(endHour, endMinute, 0, 0);

  while (isBefore(currentDate, endDate)) {
    slots.push(format(currentDate, 'HH:mm'));
    currentDate = addMinutes(currentDate, duration + bufferTime);
  }

  return slots;
};

export const calculateDuration = (startTime: string, endTime: string): number => {
  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);

  const startMinutes = startHour * 60 + startMinute;
  const endMinutes = endHour * 60 + endMinute;

  return endMinutes - startMinutes;
};

export const isWithinBusinessHours = (
  time: string,
  businessHours: { start: string; end: string }
): boolean => {
  const [hour, minute] = time.split(':').map(Number);
  const [startHour, startMinute] = businessHours.start.split(':').map(Number);
  const [endHour, endMinute] = businessHours.end.split(':').map(Number);

  const timeMinutes = hour * 60 + minute;
  const startMinutes = startHour * 60 + startMinute;
  const endMinutes = endHour * 60 + endMinute;

  return timeMinutes >= startMinutes && timeMinutes <= endMinutes;
};

export const getAvailableDates = (
  startDate: Date,
  endDate: Date,
  unavailableDates: Date[]
): Date[] => {
  const dates: Date[] = [];
  let currentDate = startDate;

  while (isBefore(currentDate, endDate) || isEqual(currentDate, endDate)) {
    const isUnavailable = unavailableDates.some(unavailableDate =>
      isEqual(startOfDay(currentDate), startOfDay(unavailableDate))
    );

    if (!isUnavailable) {
      dates.push(new Date(currentDate));
    }

    currentDate = addDays(currentDate, 1);
  }

  return dates;
};
