import { AuditAction } from '@prisma/client';
import { prisma } from '../config/database';
import { logger } from '../utils/logger';

interface AuditLogInput {
  userId?: string;
  action: AuditAction;
  resource?: string;
  resourceId?: string;
  details?: string;
  ipAddress?: string;
  userAgent?: string;
}

export class AuditService {
  async log(input: AuditLogInput): Promise<void> {
    try {
      await prisma.auditLog.create({
        data: {
          userId: input.userId,
          action: input.action,
          resource: input.resource,
          resourceId: input.resourceId,
          details: input.details,
          ipAddress: input.ipAddress,
          userAgent: input.userAgent,
        },
      });
    } catch (error) {
      // Don't let audit logging failures break the main flow
      logger.error('Failed to create audit log', { error, input });
    }
  }

  async getUserLogs(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.auditLog.count({ where: { userId } }),
    ]);

    return { logs, total };
  }
}

export const auditService = new AuditService();
