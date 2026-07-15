import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import mime from 'mime-types';
import { prisma } from '../config/database';
import { encryptionService } from './encryption.service';
import { auditService } from './audit.service';
import { env } from '../config/env';
import {
  NotFoundError,
  ForbiddenError,
  BadRequestError,
} from '../middleware/errorHandler';
import { logger } from '../utils/logger';

export class FileService {
  private encryptedDir: string;

  constructor() {
    this.encryptedDir = path.resolve(env.UPLOAD_DIR, 'encrypted');
    // Ensure directories exist
    if (!fs.existsSync(this.encryptedDir)) {
      fs.mkdirSync(this.encryptedDir, { recursive: true });
    }
  }

  /**
   * Process and encrypt an uploaded file
   */
  async processUpload(
    file: Express.Multer.File,
    userId: string,
    ipAddress?: string,
    userAgent?: string
  ) {
    // Validate file
    this.validateFile(file);

    // Generate checksum of original file
    const checksum = await encryptionService.generateChecksum(file.path);

    // Generate encrypted filename
    const encryptedName = `${crypto.randomBytes(16).toString('hex')}.enc`;
    const encryptedPath = path.join(this.encryptedDir, encryptedName);

    try {
      // Encrypt the file
      const encryptionResult = await encryptionService.encryptFile(file.path, encryptedPath);

      // Sanitize original filename
      const sanitizedName = this.sanitizeFilename(file.originalname);

      // Save file metadata to database
      const savedFile = await prisma.file.create({
        data: {
          userId,
          originalName: sanitizedName,
          encryptedName,
          mimeType: file.mimetype,
          originalSize: BigInt(file.size),
          encryptedSize: BigInt(encryptionResult.encryptedSize),
          storagePath: encryptedPath,
          status: 'ENCRYPTED',
          checksum,
          encryptionMeta: {
            create: {
              encryptionKey: encryptionResult.key,
              iv: encryptionResult.iv,
              algorithm: encryptionResult.algorithm,
              keyLength: 256,
            },
          },
        },
        include: { encryptionMeta: true },
      });

      // Update user storage usage
      await prisma.user.update({
        where: { id: userId },
        data: { storageUsed: { increment: BigInt(file.size) } },
      });

      // Audit log
      await auditService.log({
        userId,
        action: 'FILE_UPLOAD',
        resource: 'file',
        resourceId: savedFile.id,
        details: JSON.stringify({
          originalName: sanitizedName,
          size: file.size,
          mimeType: file.mimetype,
        }),
        ipAddress,
        userAgent,
      });

      logger.info(`File uploaded and encrypted: ${sanitizedName}`, { userId, fileId: savedFile.id });

      return {
        id: savedFile.id,
        originalName: savedFile.originalName,
        mimeType: savedFile.mimeType,
        originalSize: Number(savedFile.originalSize),
        status: savedFile.status,
        createdAt: savedFile.createdAt,
      };
    } finally {
      // Always delete the temporary plaintext file
      this.deleteTemp(file.path);
    }
  }

  /**
   * Get all files for a user with pagination, search, and sorting
   */
  async getFiles(
    userId: string,
    options: {
      page?: number;
      limit?: number;
      search?: string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
      mimeType?: string;
    }
  ) {
    const page = options.page || 1;
    const limit = Math.min(options.limit || 20, 100);
    const skip = (page - 1) * limit;
    const sortBy = options.sortBy || 'createdAt';
    const sortOrder = options.sortOrder || 'desc';

    const where: any = {
      userId,
      status: 'ENCRYPTED',
    };

    if (options.search) {
      where.originalName = { contains: options.search, mode: 'insensitive' };
    }

    if (options.mimeType) {
      where.mimeType = { startsWith: options.mimeType };
    }

    const [files, total] = await Promise.all([
      prisma.file.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit,
        select: {
          id: true,
          originalName: true,
          mimeType: true,
          originalSize: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.file.count({ where }),
    ]);

    return {
      files: files.map((f) => ({
        ...f,
        originalSize: Number(f.originalSize),
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get a single file by ID (must belong to user)
   */
  async getFileById(fileId: string, userId: string) {
    const file = await prisma.file.findUnique({
      where: { id: fileId },
      select: {
        id: true,
        userId: true,
        originalName: true,
        mimeType: true,
        originalSize: true,
        encryptedSize: true,
        status: true,
        checksum: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!file) {
      throw new NotFoundError('File not found');
    }

    if (file.userId !== userId) {
      throw new ForbiddenError('Access denied');
    }

    return {
      ...file,
      originalSize: Number(file.originalSize),
      encryptedSize: Number(file.encryptedSize),
    };
  }

  /**
   * Download and decrypt a file
   */
  async downloadFile(fileId: string, userId: string, ipAddress?: string, userAgent?: string) {
    const file = await prisma.file.findUnique({
      where: { id: fileId },
      include: { encryptionMeta: true },
    });

    if (!file) {
      throw new NotFoundError('File not found');
    }

    if (file.userId !== userId) {
      throw new ForbiddenError('Access denied');
    }

    if (file.status !== 'ENCRYPTED') {
      throw new BadRequestError('File is not available for download');
    }

    if (!file.encryptionMeta) {
      throw new BadRequestError('Encryption metadata not found');
    }

    // Verify encrypted file exists
    if (!fs.existsSync(file.storagePath)) {
      throw new NotFoundError('Encrypted file not found on storage');
    }

    // Get decrypt stream
    const decryptStream = encryptionService.getDecryptStream(
      file.storagePath,
      file.encryptionMeta.encryptionKey,
      file.encryptionMeta.iv
    );

    // Audit log
    await auditService.log({
      userId,
      action: 'FILE_DOWNLOAD',
      resource: 'file',
      resourceId: fileId,
      details: JSON.stringify({ originalName: file.originalName }),
      ipAddress,
      userAgent,
    });

    return {
      stream: decryptStream,
      originalName: file.originalName,
      mimeType: file.mimeType,
      originalSize: Number(file.originalSize),
    };
  }

  /**
   * Rename a file
   */
  async renameFile(
    fileId: string,
    userId: string,
    newName: string,
    ipAddress?: string,
    userAgent?: string
  ) {
    const file = await prisma.file.findUnique({
      where: { id: fileId },
    });

    if (!file) {
      throw new NotFoundError('File not found');
    }

    if (file.userId !== userId) {
      throw new ForbiddenError('Access denied');
    }

    const sanitizedName = this.sanitizeFilename(newName);

    const updatedFile = await prisma.file.update({
      where: { id: fileId },
      data: { originalName: sanitizedName },
      select: {
        id: true,
        originalName: true,
        mimeType: true,
        originalSize: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await auditService.log({
      userId,
      action: 'FILE_RENAME',
      resource: 'file',
      resourceId: fileId,
      details: JSON.stringify({ oldName: file.originalName, newName: sanitizedName }),
      ipAddress,
      userAgent,
    });

    return {
      ...updatedFile,
      originalSize: Number(updatedFile.originalSize),
    };
  }

  /**
   * Delete a file
   */
  async deleteFile(fileId: string, userId: string, ipAddress?: string, userAgent?: string) {
    const file = await prisma.file.findUnique({
      where: { id: fileId },
    });

    if (!file) {
      throw new NotFoundError('File not found');
    }

    if (file.userId !== userId) {
      throw new ForbiddenError('Access denied');
    }

    // Delete the encrypted file from storage
    if (fs.existsSync(file.storagePath)) {
      fs.unlinkSync(file.storagePath);
    }

    // Delete from database (cascade will handle encryption metadata)
    await prisma.file.delete({
      where: { id: fileId },
    });

    // Update user storage usage
    await prisma.user.update({
      where: { id: userId },
      data: { storageUsed: { decrement: file.originalSize } },
    });

    await auditService.log({
      userId,
      action: 'FILE_DELETE',
      resource: 'file',
      resourceId: fileId,
      details: JSON.stringify({ originalName: file.originalName }),
      ipAddress,
      userAgent,
    });

    logger.info(`File deleted: ${file.originalName}`, { userId, fileId });
  }

  /**
   * Validate file constraints
   */
  private validateFile(file: Express.Multer.File): void {
    // Verify MIME type matches extension
    const expectedMime = mime.lookup(file.originalname);
    if (expectedMime && expectedMime !== file.mimetype) {
      logger.warn('MIME type mismatch', {
        originalName: file.originalname,
        declaredMime: file.mimetype,
        expectedMime,
      });
    }

    // Check file is not empty
    if (file.size === 0) {
      throw new BadRequestError('File is empty');
    }
  }

  /**
   * Sanitize filename to prevent path traversal and injection
   */
  private sanitizeFilename(filename: string): string {
    // Remove path components
    let sanitized = path.basename(filename);
    // Remove null bytes
    sanitized = sanitized.replace(/\0/g, '');
    // Remove path traversal sequences
    sanitized = sanitized.replace(/\.\./g, '');
    // Replace dangerous characters
    sanitized = sanitized.replace(/[<>:"/\\|?*]/g, '_');
    // Limit length
    if (sanitized.length > 255) {
      const ext = path.extname(sanitized);
      sanitized = sanitized.substring(0, 255 - ext.length) + ext;
    }
    return sanitized || 'unnamed_file';
  }

  /**
   * Delete temporary file
   */
  private deleteTemp(filePath: string): void {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (error) {
      logger.error('Failed to delete temp file', { filePath, error });
    }
  }
}

export const fileService = new FileService();
