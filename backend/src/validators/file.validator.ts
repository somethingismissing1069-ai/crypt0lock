import { z } from 'zod';

export const fileQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().max(255).optional(),
  sortBy: z.enum(['createdAt', 'originalName', 'originalSize', 'mimeType']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  mimeType: z.string().max(100).optional(),
});

export const renameFileSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(255, 'Name must be at most 255 characters')
    .trim(),
});

export type FileQueryInput = z.infer<typeof fileQuerySchema>;
export type RenameFileInput = z.infer<typeof renameFileSchema>;
