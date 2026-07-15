import { Router } from 'express';
import { fileController } from '../controllers/file.controller';
import { authenticate } from '../middleware/auth.middleware';
import { uploadLimiter } from '../middleware/rateLimiter';
import { upload } from '../config/multer';

const router = Router();

// All routes require authentication
router.use(authenticate);

// File operations
router.post('/upload', uploadLimiter, upload.array('files', 10), fileController.upload);
router.get('/', fileController.getFiles);
router.get('/:id', fileController.getFile);
router.get('/:id/download', fileController.downloadFile);
router.put('/:id', fileController.renameFile);
router.delete('/:id', fileController.deleteFile);

export { router as fileRoutes };
