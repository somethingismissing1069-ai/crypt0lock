import { prisma } from '../config/database';
import { NotFoundError } from '../middleware/errorHandler';
import { auditService } from './audit.service';

export class UserService {
  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        status: true,
        emailVerified: true,
        storageUsed: true,
        storageLimit: true,
        createdAt: true,
        lastLoginAt: true,
        _count: {
          select: { files: true },
        },
      },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return {
      ...user,
      storageUsed: Number(user.storageUsed),
      storageLimit: Number(user.storageLimit),
      totalFiles: user._count.files,
    };
  }

  async updateProfile(
    userId: string,
    data: { firstName?: string; lastName?: string },
    ipAddress?: string,
    userAgent?: string
  ) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        status: true,
        emailVerified: true,
        storageUsed: true,
        storageLimit: true,
      },
    });

    await auditService.log({
      userId,
      action: 'USER_PROFILE_UPDATE',
      resource: 'user',
      resourceId: userId,
      details: JSON.stringify(data),
      ipAddress,
      userAgent,
    });

    return {
      ...user,
      storageUsed: Number(user.storageUsed),
      storageLimit: Number(user.storageLimit),
    };
  }

  async getDashboardStats(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        storageUsed: true,
        storageLimit: true,
      },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const [totalFiles, recentFiles, filesByStatus] = await Promise.all([
      prisma.file.count({ where: { userId, status: 'ENCRYPTED' } }),
      prisma.file.findMany({
        where: { userId, status: 'ENCRYPTED' },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          originalName: true,
          mimeType: true,
          originalSize: true,
          createdAt: true,
          status: true,
        },
      }),
      prisma.file.groupBy({
        by: ['status'],
        where: { userId },
        _count: { status: true },
      }),
    ]);

    return {
      totalFiles,
      storageUsed: Number(user.storageUsed),
      storageLimit: Number(user.storageLimit),
      storagePercentage: Number(user.storageUsed) / Number(user.storageLimit) * 100,
      recentFiles: recentFiles.map((f) => ({
        ...f,
        originalSize: Number(f.originalSize),
      })),
      filesByStatus: filesByStatus.reduce((acc, item) => {
        acc[item.status] = item._count.status;
        return acc;
      }, {} as Record<string, number>),
    };
  }
}

export const userService = new UserService();
