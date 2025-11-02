import { prisma } from '../config/database';
import { cacheService } from '../config/redis';
import { logger } from '../utils/logger';
import { NotFoundError, ConflictError } from '../utils/errors';

interface TimeSlot {
  startTime: Date;
  endTime: Date;
  available: boolean;
}

interface AvailabilityRule {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

export class AvailabilityService {
  private readonly CACHE_TTL = 300; // 5 minutes

  async checkAvailability(
    serviceId: string,
    providerId: string,
    startTime: Date,
    endTime: Date
  ): Promise<boolean> {
    const cacheKey = `availability:${serviceId}:${providerId}:${startTime.toISOString()}:${endTime.toISOString()}`;
    
    const cached = await cacheService.get<boolean>(cacheKey);
    if (cached !== null) {
      return cached;
    }

    // Check if provider has availability rules
    const availabilityRules = await this.getProviderAvailabilityRules(providerId);
    
    if (!this.isWithinAvailabilityRules(startTime, endTime, availabilityRules)) {
      await cacheService.set(cacheKey, false, this.CACHE_TTL);
      return false;
    }

    // Check for existing bookings
    const conflictingBookings = await prisma.booking.findMany({
      where: {
        serviceId,
        providerId,
        status: {
          in: ['pending', 'confirmed', 'in_progress'],
        },
        OR: [
          {
            AND: [
              { startTime: { lte: startTime } },
              { endTime: { gt: startTime } },
            ],
          },
          {
            AND: [
              { startTime: { lt: endTime } },
              { endTime: { gte: endTime } },
            ],
          },
          {
            AND: [
              { startTime: { gte: startTime } },
              { endTime: { lte: endTime } },
            ],
          },
        ],
      },
    });

    const isAvailable = conflictingBookings.length === 0;
    await cacheService.set(cacheKey, isAvailable, this.CACHE_TTL);

    return isAvailable;
  }

  async getAvailableTimeSlots(
    serviceId: string,
    providerId: string,
    date: Date,
    duration: number // in minutes
  ): Promise<TimeSlot[]> {
    const cacheKey = `timeslots:${serviceId}:${providerId}:${date.toISOString()}:${duration}`;
    
    const cached = await cacheService.get<TimeSlot[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const availabilityRules = await this.getProviderAvailabilityRules(providerId);
    const dayOfWeek = date.getDay();
    
    const dayRules = availabilityRules.filter(
      rule => rule.dayOfWeek === dayOfWeek && rule.isAvailable
    );

    if (dayRules.length === 0) {
      return [];
    }

    const timeSlots: TimeSlot[] = [];

    for (const rule of dayRules) {
      const [startHour, startMinute] = rule.startTime.split(':').map(Number);
      const [endHour, endMinute] = rule.endTime.split(':').map(Number);

      let currentTime = new Date(date);
      currentTime.setHours(startHour, startMinute, 0, 0);

      const endTime = new Date(date);
      endTime.setHours(endHour, endMinute, 0, 0);

      while (currentTime < endTime) {
        const slotEnd = new Date(currentTime.getTime() + duration * 60000);
        
        if (slotEnd <= endTime) {
          const isAvailable = await this.checkAvailability(
            serviceId,
            providerId,
            currentTime,
            slotEnd
          );

          timeSlots.push({
            startTime: new Date(currentTime),
            endTime: new Date(slotEnd),
            available: isAvailable,
          });
        }

        currentTime = new Date(currentTime.getTime() + duration * 60000);
      }
    }

    await cacheService.set(cacheKey, timeSlots, this.CACHE_TTL);
    return timeSlots;
  }

  async setProviderAvailability(
    providerId: string,
    rules: AvailabilityRule[]
  ): Promise<void> {
    await prisma.providerAvailability.deleteMany({
      where: { providerId },
    });

    await prisma.providerAvailability.createMany({
      data: rules.map(rule => ({
        providerId,
        ...rule,
      })),
    });

    await cacheService.delPattern(`availability:*:${providerId}:*`);
    await cacheService.delPattern(`timeslots:*:${providerId}:*`);

    logger.info(`Updated availability rules for provider ${providerId}`);
  }

  async blockTimeSlot(
    providerId: string,
    startTime: Date,
    endTime: Date,
    reason?: string
  ): Promise<void> {
    await prisma.blockedTimeSlot.create({
      data: {
        providerId,
        startTime,
        endTime,
        reason,
      },
    });

    await cacheService.delPattern(`availability:*:${providerId}:*`);
    await cacheService.delPattern(`timeslots:*:${providerId}:*`);

    logger.info(`Blocked time slot for provider ${providerId}`);
  }

  async unblockTimeSlot(blockId: string): Promise<void> {
    const block = await prisma.blockedTimeSlot.findUnique({
      where: { id: blockId },
    });

    if (!block) {
      throw new NotFoundError('Blocked time slot not found');
    }

    await prisma.blockedTimeSlot.delete({
      where: { id: blockId },
    });

    await cacheService.delPattern(`availability:*:${block.providerId}:*`);
    await cacheService.delPattern(`timeslots:*:${block.providerId}:*`);

    logger.info(`Unblocked time slot ${blockId}`);
  }

  private async getProviderAvailabilityRules(
    providerId: string
  ): Promise<AvailabilityRule[]> {
    const cacheKey = `availability:rules:${providerId}`;
    
    const cached = await cacheService.get<AvailabilityRule[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const rules = await prisma.providerAvailability.findMany({
      where: { providerId },
    });

    await cacheService.set(cacheKey, rules, 3600); // Cache for 1 hour
    return rules;
  }

  private isWithinAvailabilityRules(
    startTime: Date,
    endTime: Date,
    rules: AvailabilityRule[]
  ): boolean {
    const dayOfWeek = startTime.getDay();
    const startTimeStr = `${startTime.getHours().toString().padStart(2, '0')}:${startTime.getMinutes().toString().padStart(2, '0')}`;
    const endTimeStr = `${endTime.getHours().toString().padStart(2, '0')}:${endTime.getMinutes().toString().padStart(2, '0')}`;

    const applicableRules = rules.filter(
      rule => rule.dayOfWeek === dayOfWeek && rule.isAvailable
    );

    if (applicableRules.length === 0) {
      return false;
    }

    return applicableRules.some(
      rule => startTimeStr >= rule.startTime && endTimeStr <= rule.endTime
    );
  }

  async invalidateCache(providerId: string): Promise<void> {
    await cacheService.delPattern(`availability:*:${providerId}:*`);
    await cacheService.delPattern(`timeslots:*:${providerId}:*`);
    await cacheService.del(`availability:rules:${providerId}`);
  }
}
