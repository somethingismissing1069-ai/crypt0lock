export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  emailVerified: boolean;
  storageUsed?: number;
  storageLimit?: number;
  totalFiles?: number;
  createdAt?: string;
  lastLoginAt?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface FileItem {
  id: string;
  originalName: string;
  mimeType: string;
  originalSize: number;
  encryptedSize?: number;
  status: string;
  checksum?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalFiles: number;
  storageUsed: number;
  storageLimit: number;
  storagePercentage: number;
  recentFiles: FileItem[];
  filesByStatus: Record<string, number>;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  errors?: any;
}

export interface PaginatedResponse<T> {
  success: boolean;
  message: string;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}
