import prisma from '../config/database';
import { CreateDisputeInput, UpdateDisputeInput } from '@local-service-exchange/shared/validators/disputeValidator';

export class DisputeService {
  async createDispute(userId: string, data: CreateDisputeInput) {
    const booking = await prisma.booking.findUnique({
      where: { id: data.bookingId },
      include: { service: true }
    });

    if (!booking) {
      throw new Error('Booking not found');
    }

    if (booking.customerId !== userId && booking.providerId !== userId) {
      throw new Error('Unauthorized to create dispute for this booking');
    }

    const dispute = await prisma.dispute.create({
      data: {
        bookingId: data.bookingId,
        raisedBy: userId,
        reason: data.reason,
        description: data.description,
        evidence: data.evidence || [],
        requestedResolution: data.requestedResolution,
        amount: data.amount,
        status: 'open'
      },
      include: {
        booking: {
          include: {
            service: true,
            customer: true,
            provider: true
          }
        }
      }
    });

    return dispute;
  }

  async getDisputeById(disputeId: string, userId: string) {
    const dispute = await prisma.dispute.findUnique({
      where: { id: disputeId },
      include: {
        booking: {
          include: {
            service: true,
            customer: true,
            provider: true
          }
        },
        messages: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!dispute) {
      throw new Error('Dispute not found');
    }

    const booking = dispute.booking;
    if (booking.customerId !== userId && booking.providerId !== userId) {
      throw new Error('Unauthorized to view this dispute');
    }

    return dispute;
  }

  async getUserDisputes(userId: string, page: number = 1, pageSize: number = 10, status?: string) {
    const skip = (page - 1) * pageSize;
    const where: any = {
      booking: {
        OR: [
          { customerId: userId },
          { providerId: userId }
        ]
      }
    };

    if (status) {
      where.status = status;
    }

    const [disputes, total] = await Promise.all([
      prisma.dispute.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          booking: {
            include: {
              service: true,
              customer: true,
              provider: true
            }
          }
        }
      }),
      prisma.dispute.count({ where })
    ]);

    return {
      data: disputes,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    };
  }

  async updateDispute(disputeId: string, userId: string, data: UpdateDisputeInput) {
    const dispute = await this.getDisputeById(disputeId, userId);

    const updated = await prisma.dispute.update({
      where: { id: disputeId },
      data: {
        status: data.status,
        resolution: data.resolution,
        resolutionType: data.resolutionType,
        adminNotes: data.adminNotes
      },
      include: {
        booking: {
          include: {
            service: true,
            customer: true,
            provider: true
          }
        }
      }
    });

    return updated;
  }

  async addMessage(disputeId: string, userId: string, message: string, attachments?: string[]) {
    const dispute = await this.getDisputeById(disputeId, userId);

    const disputeMessage = await prisma.disputeMessage.create({
      data: {
        disputeId,
        senderId: userId,
        message,
        attachments: attachments || []
      }
    });

    return disputeMessage;
  }

  async escalateDispute(disputeId: string, userId: string, reason: string, priority: string) {
    const dispute = await this.getDisputeById(disputeId, userId);

    const updated = await prisma.dispute.update({
      where: { id: disputeId },
      data: {
        status: 'escalated',
        escalationReason: reason,
        priority,
        escalatedAt: new Date()
      }
    });

    return updated;
  }

  async resolveDispute(disputeId: string, adminId: string, resolution: string, resolutionType: string) {
    const dispute = await prisma.dispute.update({
      where: { id: disputeId },
      data: {
        status: 'resolved',
        resolution,
        resolutionType,
        resolvedBy: adminId,
        resolvedAt: new Date()
      },
      include: {
        booking: {
          include: {
            service: true,
            customer: true,
            provider: true
          }
        }
      }
    });

    return dispute;
  }
}
