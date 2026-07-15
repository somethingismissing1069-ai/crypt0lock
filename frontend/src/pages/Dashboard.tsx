import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  DocumentIcon,
  CloudArrowUpIcon,
  ShieldCheckIcon,
  CircleStackIcon,
  ArrowTrendingUpIcon,
} from '@heroicons/react/24/outline';
import { userService } from '../services/user.service';
import { useAuth } from '../context/AuthContext';
import { DashboardStats } from '../types';
import { formatFileSize, formatDate } from '../utils/format';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await userService.getDashboardStats();
      if (response.success && response.data) {
        setStats(response.data);
      }
    } catch (error) {
      console.error('Failed to load dashboard stats', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner size="lg" className="min-h-[60vh]" />;
  }

  const storagePercent = stats ? Math.min(stats.storagePercentage, 100) : 0;

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Welcome back, {user?.firstName}!
          </h1>
          <p className="text-dark-400 mt-1">Here's an overview of your encrypted storage</p>
        </div>
        <Link to="/upload" className="btn-primary flex items-center space-x-2">
          <CloudArrowUpIcon className="h-5 w-5" />
          <span>Upload Files</span>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <DocumentIcon className="h-8 w-8 text-primary-400" />
            <ArrowTrendingUpIcon className="h-4 w-4 text-green-400" />
          </div>
          <p className="text-2xl font-bold text-white">{stats?.totalFiles || 0}</p>
          <p className="text-sm text-dark-400">Total Files</p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <CircleStackIcon className="h-8 w-8 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-white">
            {formatFileSize(stats?.storageUsed || 0)}
          </p>
          <p className="text-sm text-dark-400">Storage Used</p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <ShieldCheckIcon className="h-8 w-8 text-green-400" />
          </div>
          <p className="text-2xl font-bold text-white">
            {stats?.filesByStatus?.ENCRYPTED || 0}
          </p>
          <p className="text-sm text-dark-400">Encrypted Files</p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <CloudArrowUpIcon className="h-8 w-8 text-purple-400" />
          </div>
          <p className="text-2xl font-bold text-white">
            {formatFileSize(stats?.storageLimit || 0)}
          </p>
          <p className="text-sm text-dark-400">Storage Limit</p>
        </div>
      </div>

      {/* Storage Progress */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Storage Usage</h3>
          <span className="text-sm text-dark-400">
            {formatFileSize(stats?.storageUsed || 0)} / {formatFileSize(stats?.storageLimit || 0)}
          </span>
        </div>
        <div className="w-full bg-dark-700 rounded-full h-3">
          <div
            className={`h-3 rounded-full transition-all duration-500 ${
              storagePercent > 90 ? 'bg-red-500' : storagePercent > 70 ? 'bg-yellow-500' : 'bg-primary-500'
            }`}
            style={{ width: `${storagePercent}%` }}
          />
        </div>
        <p className="text-xs text-dark-400 mt-2">{storagePercent.toFixed(1)}% used</p>
      </div>

      {/* Recent Files */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-white">Recently Uploaded</h3>
          <Link to="/files" className="text-sm text-primary-400 hover:text-primary-300">
            View All
          </Link>
        </div>
        {stats?.recentFiles && stats.recentFiles.length > 0 ? (
          <div className="space-y-3">
            {stats.recentFiles.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between p-3 bg-dark-700/50 rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <DocumentIcon className="h-8 w-8 text-primary-400" />
                  <div>
                    <p className="text-sm font-medium text-white">{file.originalName}</p>
                    <p className="text-xs text-dark-400">
                      {formatFileSize(file.originalSize)} &bull; {formatDate(file.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <ShieldCheckIcon className="h-4 w-4 text-green-400" />
                  <span className="text-xs text-green-400">Encrypted</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <DocumentIcon className="h-12 w-12 text-dark-500 mx-auto mb-3" />
            <p className="text-dark-400">No files uploaded yet</p>
            <Link to="/upload" className="text-primary-400 text-sm hover:text-primary-300 mt-2 inline-block">
              Upload your first file
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
