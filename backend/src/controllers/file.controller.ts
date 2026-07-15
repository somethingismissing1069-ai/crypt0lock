import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types';
import { fileService } from '../services/file.service';
import { sendSuccess, sendPaginated } from '../utils/apiResponse';
import { BadRequestError } from '../middleware/errorHandler';

function getHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export class FileController {
  async upload(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const files = req.files as Express.Multer.File[];
      const ipAddress = req.ip || req.socket.remoteAddress;
      const userAgent = getHeader(req.headers['user-agent']);

      if (!files || files.length === 0) {
        throw new BadRequestError('No files uploaded');
      }

      const results = await Promise.all(
        files.map((file) => fileService.processUpload(file, req.user!.id, ipAddress, userAgent))
      );

      sendSuccess(res, results, `${results.length} file(s) uploaded successfully`, 201);
    } catch (error) {
      next(error);
    }
  }

  async getFiles(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { page, limit, search, sortBy, sortOrder, mimeType } = req.query as any;

      const result = await fileService.getFiles(req.user!.id, {
        page: page ? parseInt(page) : undefined,
        limit: limit ? parseInt(limit) : undefined,
        search,
        sortBy,
        sortOrder,
        mimeType,
      });

      sendPaginated(res, result.files, result.total, result.page, result.limit, 'Files retrieved');
    } catch (error) {
      next(error);
    }
  }

  async getFile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const file = await fileService.getFileById(req.params.id, req.user!.id);
      sendSuccess(res, file, 'File retrieved');
    } catch (error) {
      next(error);
    }
  }

  async downloadFile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const ipAddress = req.ip || req.socket.remoteAddress;
      const userAgent = getHeader(req.headers['user-agent']);

      const { stream, originalName, mimeType, originalSize } = await fileService.downloadFile(
        req.params.id,
        req.user!.id,
        ipAddress,
        userAgent
      );

      // Set headers for file download
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(originalName)}"`);
      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Length', originalSize.toString());
      res.setHeader('X-Content-Type-Options', 'nosniff');

      // Pipe decrypted stream to response
      (stream as any).pipe(res);
    } catch (error) {
      next(error);
    }
  }

  async renameFile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name } = req.body;
      const ipAddress = req.ip || req.socket.remoteAddress;
      const userAgent = getHeader(req.headers['user-agent']);

      if (!name || typeof name !== 'string') {
        throw new BadRequestError('Name is required');
      }

      const file = await fileService.renameFile(
        req.params.id,
        req.user!.id,
        name,
        ipAddress,
        userAgent
      );
      sendSuccess(res, file, 'File renamed successfully');
    } catch (error) {
      next(error);
    }
  }

  async deleteFile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const ipAddress = req.ip || req.socket.remoteAddress;
      const userAgent = getHeader(req.headers['user-agent']);

      await fileService.deleteFile(req.params.id, req.user!.id, ipAddress, userAgent);
      sendSuccess(res, null, 'File deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const fileController = new FileController();
