export class TimeService {
  formatDuration(milliseconds: number): string {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  }

  parseTimeString(timeString: string): { hours: number; minutes: number } | null {
    const match = timeString.match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return null;

    const hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);

    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
      return null;
    }

    return { hours, minutes };
  }

  formatTime(hours: number, minutes: number, format: '12h' | '24h' = '24h'): string {
    if (format === '12h') {
      const period = hours >= 12 ? 'PM' : 'AM';
      const displayHours = hours % 12 || 12;
      return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
    }

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  }

  addMinutes(timeString: string, minutesToAdd: number): string {
    const parsed = this.parseTimeString(timeString);
    if (!parsed) return timeString;

    let totalMinutes = parsed.hours * 60 + parsed.minutes + minutesToAdd;
    totalMinutes = ((totalMinutes % 1440) + 1440) % 1440;

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return this.formatTime(hours, minutes);
  }

  getTimeDifference(start: string, end: string): number {
    const startParsed = this.parseTimeString(start);
    const endParsed = this.parseTimeString(end);

    if (!startParsed || !endParsed) return 0;

    const startMinutes = startParsed.hours * 60 + startParsed.minutes;
    const endMinutes = endParsed.hours * 60 + endParsed.minutes;

    return endMinutes - startMinutes;
  }

  isTimeInRange(time: string, start: string, end: string): boolean {
    const timeParsed = this.parseTimeString(time);
    const startParsed = this.parseTimeString(start);
    const endParsed = this.parseTimeString(end);

    if (!timeParsed || !startParsed || !endParsed) return false;

    const timeMinutes = timeParsed.hours * 60 + timeParsed.minutes;
    const startMinutes = startParsed.hours * 60 + startParsed.minutes;
    const endMinutes = endParsed.hours * 60 + endParsed.minutes;

    return timeMinutes >= startMinutes && timeMinutes <= endMinutes;
  }

  getTimeSlots(start: string, end: string, intervalMinutes: number): string[] {
    const slots: string[] = [];
    let current = start;

    while (this.getTimeDifference(current, end) >= 0) {
      slots.push(current);
      current = this.addMinutes(current, intervalMinutes);
      
      if (this.getTimeDifference(current, end) < 0) break;
    }

    return slots;
  }
}

export const timeService = new TimeService();
