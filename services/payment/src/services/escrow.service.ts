import { PrismaClient } from '@prisma/client';
import { ApiError } from '../utils/errors';
import logger from '../utils/logger';

const prisma = new PrismaClient();

export class EscrowService {
  async createEscrow(data: {
    bookingId: string;
    milestones?: Array<{
      description: string;
      amount: number;
      percentage?: number;
      dueDate?: Date;
    }>;
    userId: string;
  }) {
    const booking = await prisma.booking.findUnique({
      where: { id: data.bookingId },
      include: {
        client: true,
        provider: true
      }
    });

    if (!booking) {
      throw new ApiError(404, 'Booking not found');
    }

    if (booking.clientId !== data.userId) {
      throw new ApiError(403, 'Only the client can create escrow');
    }

    const existingEscrow = await prisma.escrowAccount.findUnique({
      where: { bookingId: booking.id }
    });

    if (existingEscrow) {
      throw new ApiError(400, 'Escrow already exists for this booking');
    }

    const escrow = await prisma.escrowAccount.create({
      data: {
        bookingId: booking.id,
        clientId: booking.clientId,
        providerId: booking.providerId,
        amount: booking.totalAmount,
        currency: booking.currency,
        status: 'CREATED',
        autoReleaseDays: 7,
        requiresApproval: true
      }
    });

    if (data.milestones && data.milestones.length > 0) {
      await prisma.escrowMilestone.createMany({
        data: data.milestones.map(m => ({
          escrowId: escrow.id,
          description: m.description,
          amount: m.amount,
          percentage: m.percentage,
          dueDate: m.dueDate,
          status: 'PENDING'
        }))
      });
    }

    logger.info(`Escrow created: ${escrow.id}`);

    return escrow;
  }

  async fundEscrow(data: {
    escrowId: string;
    paymentMethodId: string;
    userId: string;
  }) {
    const escrow = await prisma.escrowAccount.findUnique({
      where: { id: data.escrowId },
      include: {
        booking: true
      }
    });

    if (!escrow) {
      throw new ApiError(404, 'Escrow not found');
    }

    if (escrow.clientId !== data.userId) {
      throw new ApiError(403, 'Unauthorized');
    }

    if (escrow.status !== 'CREATED') {
      throw new ApiError(400, 'Escrow already funded or released');
    }

    await prisma.escrowAccount.update({
      where: { id: escrow.id },
      data: {
        status: 'FUNDED',
        fundedAt: new Date()
      }
    });

    await prisma.payment.create({
      data: {
        bookingId: escrow.bookingId,
        payerId: escrow.clientId,
        payeeId: escrow.providerId,
        amount: escrow.amount,
        currency: escrow.currency,
        paymentMethodType: 'CREDIT_CARD',
        status: 'completed',
        completedAt: new Date()
      }
    });

    logger.info(`Escrow funded: ${escrow.id}`);

    return {
      escrowId: escrow.id,
      status: 'FUNDED',
      fundedAt: new Date()
    };
  }

  async releaseFunds(data: {
    escrowId: string;
    milestoneId?: string;
    userId: string;
  }) {
    const escrow = await prisma.escrowAccount.findUnique({
      where: { id: data.escrowId },
      include: {
        milestones: true,
        booking: true
      }
    });

    if (!escrow) {
      throw new ApiError(404, 'Escrow not found');
    }

    if (escrow.clientId !== data.userId) {
      throw new ApiError(403, 'Only the client can release funds');
    }

    if (escrow.status !== 'FUNDED') {
      throw new ApiError(400, 'Escrow must be funded before releasing');
    }

    if (data.milestoneId) {
      const milestone = await prisma.escrowMilestone.findUnique({
        where: { id: data.milestoneId }
      });

      if (!milestone || milestone.escrowId !== escrow.id) {
        throw new ApiError(404, 'Milestone not found');
      }

      if (milestone.status === 'RELEASED') {
        throw new ApiError(400, 'Milestone already released');
      }

      await prisma.escrowMilestone.update({
        where: { id: milestone.id },
        data: {
          status: 'RELEASED',
          releasedAt: new Date()
        }
      });

      logger.info(`Milestone released: ${milestone.id}`);

      const allReleased = await prisma.escrowMilestone.count({
        where: {
          escrowId: escrow.id,
          status: { not: 'RELEASED' }
        }
      });

      if (allReleased === 0) {
        await prisma.escrowAccount.update({
          where: { id: escrow.id },
          data: {
            status: 'RELEASED',
            releasedAt: new Date()
          }
        });
      }

      return {
        milestoneId: milestone.id,
        status: 'RELEASED',
        amount: milestone.amount
      };
    } else {
      await prisma.escrowAccount.update({
        where: { id: escrow.id },
        data: {
          status: 'RELEASED',
          releasedAt: new Date()
        }
      });

      if (escrow.milestones.length > 0) {
        await prisma.escrowMilestone.updateMany({
          where: { escrowId: escrow.id },
          data: {
            status: 'RELEASED',
            releasedAt: new Date()
          }
        });
      }

      logger.info(`Escrow fully released: ${escrow.id}`);

      return {
        escrowId: escrow.id,
        status: 'RELEASED',
        amount: escrow.amount
      };
    }
  }

  async refundEscrow(data: {
    escrowId: string;
    reason: string;
    userId: string;
  }) {
    const escrow = await prisma.escrowAccount.findUnique({
      where: { id: data.escrowId }
    });

    if (!escrow) {
      throw new ApiError(404, 'Escrow not found');
    }

    if (escrow.clientId !== data.userId && escrow.providerId !== data.userId) {
      throw new ApiError(403, 'Unauthorized');
    }

    if (escrow.status === 'RELEASED') {
      throw new ApiError(400, 'Cannot refund released escrow');
    }

    if (escrow.status === 'REFUNDED') {
      throw new ApiError(400, 'Escrow already refunded');
    }

    await prisma.escrowAccount.update({
      where: { id: escrow.id },
      data: {
        status: 'REFUNDED'
      }
    });

    logger.info(`Escrow refunded: ${escrow.id}`);

    return {
      escrowId: escrow.id,
      status: 'REFUNDED',
      amount: escrow.amount
    };
  }

  async getEscrow(escrowId: string, userId: string) {
    const escrow = await prisma.escrowAccount.findUnique({
      where: { id: escrowId },
      include: {
        milestones: {
          orderBy: { dueDate: 'asc' }
        },
        booking: {
          include: {
            service: {
              select: {
                title: true
              }
            }
          }
        }
      }
    });

    if (!escrow) {
      throw new ApiError(404, 'Escrow not found');
    }

    if (escrow.clientId !== userId && escrow.providerId !== userId) {
      throw new ApiError(403, 'Unauthorized');
    }

    return escrow;
  }

  async completeMilestone(data: {
    milestoneId: string;
    userId: string;
  }) {
    const milestone = await prisma.escrowMilestone.findUnique({
      where: { id: data.milestoneId },
      include: {
        escrow: true
      }
    });

    if (!milestone) {
      throw new ApiError(404, 'Milestone not found');
    }

    if (milestone.escrow.providerId !== data.userId) {
      throw new ApiError(403, 'Only the provider can mark milestone as completed');
    }

    if (milestone.status !== 'PENDING') {
      throw new ApiError(400, 'Milestone already completed or released');
    }

    await prisma.escrowMilestone.update({
      where: { id: milestone.id },
      data: {
        status: 'COMPLETED',
        completedAt: new Date()
      }
    });

    logger.info(`Milestone completed: ${milestone.id}`);

    return {
      milestoneId: milestone.id,
      status: 'COMPLETED'
    };
  }

  async approveMilestone(data: {
    milestoneId: string;
    userId: string;
  }) {
    const milestone = await prisma.escrowMilestone.findUnique({
      where: { id: data.milestoneId },
      include: {
        escrow: true
      }
    });

    if (!milestone) {
      throw new ApiError(404, 'Milestone not found');
    }

    if (milestone.escrow.clientId !== data.userId) {
      throw new ApiError(403, 'Only the client can approve milestone');
    }

    if (milestone.status !== 'COMPLETED') {
      throw new ApiError(400, 'Milestone must be completed before approval');
    }

    await prisma.escrowMilestone.update({
      where: { id: milestone.id },
      data: {
        status: 'APPROVED',
        approvedAt: new Date()
      }
    });

    logger.info(`Milestone approved: ${milestone.id}`);

    return {
      milestoneId: milestone.id,
      status: 'APPROVED'
    };
  }
}
