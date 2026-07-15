import api from './api';
import { ApiResponse, User, DashboardStats } from '../types';

export const userService = {
  async getProfile(): Promise<ApiResponse<User>> {
    const response = await api.get('/user/profile');
    return response.data;
  },

  async updateProfile(data: { firstName?: string; lastName?: string }): Promise<ApiResponse<User>> {
    const response = await api.put('/user/profile', data);
    return response.data;
  },

  async getDashboardStats(): Promise<ApiResponse<DashboardStats>> {
    const response = await api.get('/user/dashboard');
    return response.data;
  },
};
