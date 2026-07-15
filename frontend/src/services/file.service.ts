import api from './api';
import { ApiResponse, FileItem, PaginatedResponse } from '../types';

interface FileQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  mimeType?: string;
}

export const fileService = {
  async uploadFiles(files: File[], onProgress?: (progress: number) => void): Promise<ApiResponse<FileItem[]>> {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));

    const response = await api.post('/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (event.total && onProgress) {
          const progress = Math.round((event.loaded * 100) / event.total);
          onProgress(progress);
        }
      },
    });

    return response.data;
  },

  async getFiles(params?: FileQueryParams): Promise<PaginatedResponse<FileItem>> {
    const response = await api.get('/files', { params });
    return response.data;
  },

  async getFile(id: string): Promise<ApiResponse<FileItem>> {
    const response = await api.get(`/files/${id}`);
    return response.data;
  },

  async downloadFile(id: string, fileName: string): Promise<void> {
    const response = await api.get(`/files/${id}/download`, {
      responseType: 'blob',
    });

    // Create download link
    const blob = new Blob([response.data]);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  async renameFile(id: string, name: string): Promise<ApiResponse<FileItem>> {
    const response = await api.put(`/files/${id}`, { name });
    return response.data;
  },

  async deleteFile(id: string): Promise<ApiResponse> {
    const response = await api.delete(`/files/${id}`);
    return response.data;
  },
};
