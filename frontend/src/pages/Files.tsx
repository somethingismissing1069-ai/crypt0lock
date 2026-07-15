import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  DocumentIcon,
  MagnifyingGlassIcon,
  ArrowDownTrayIcon,
  PencilIcon,
  TrashIcon,
  CloudArrowUpIcon,
  ShieldCheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FunnelIcon,
} from '@heroicons/react/24/outline';
import { fileService } from '../services/file.service';
import { FileItem } from '../types';
import { formatFileSize, formatDate, truncateFilename } from '../utils/format';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function Files() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');

  const loadFiles = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fileService.getFiles({
        page,
        limit: 20,
        search: search || undefined,
        sortBy,
        sortOrder,
      });
      if (response.success) {
        setFiles(response.data);
        setTotalPages(response.pagination.totalPages);
        setTotal(response.pagination.total);
      }
    } catch (error) {
      toast.error('Failed to load files');
    } finally {
      setLoading(false);
    }
  }, [page, search, sortBy, sortOrder]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadFiles();
  };

  const handleDownload = async (file: FileItem) => {
    try {
      toast.info(`Decrypting ${file.originalName}...`);
      await fileService.downloadFile(file.id, file.originalName);
      toast.success('File downloaded successfully');
    } catch (error) {
      toast.error('Download failed');
    }
  };

  const handleRename = async (file: FileItem) => {
    if (renamingId === file.id) {
      if (newName.trim() && newName !== file.originalName) {
        try {
          await fileService.renameFile(file.id, newName.trim());
          toast.success('File renamed');
          loadFiles();
        } catch (error) {
          toast.error('Rename failed');
        }
      }
      setRenamingId(null);
      setNewName('');
    } else {
      setRenamingId(file.id);
      setNewName(file.originalName);
    }
  };

  const handleDelete = async (file: FileItem) => {
    if (!window.confirm(`Are you sure you want to delete "${file.originalName}"? This cannot be undone.`)) {
      return;
    }
    try {
      await fileService.deleteFile(file.id);
      toast.success('File deleted');
      loadFiles();
    } catch (error) {
      toast.error('Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">File Manager</h1>
          <p className="text-dark-400 text-sm mt-1">{total} encrypted file(s)</p>
        </div>
        <Link to="/upload" className="btn-primary flex items-center space-x-2">
          <CloudArrowUpIcon className="h-5 w-5" />
          <span>Upload</span>
        </Link>
      </div>

      {/* Search & Sort */}
      <div className="card flex flex-col sm:flex-row gap-4">
        <form onSubmit={handleSearch} className="flex-1 relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-dark-400" />
          <input
            type="text"
            className="input-field pl-10"
            placeholder="Search files..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
        <div className="flex items-center space-x-3">
          <FunnelIcon className="h-5 w-5 text-dark-400" />
          <select
            className="input-field w-auto"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="createdAt">Date</option>
            <option value="originalName">Name</option>
            <option value="originalSize">Size</option>
          </select>
          <select
            className="input-field w-auto"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
          >
            <option value="desc">Newest</option>
            <option value="asc">Oldest</option>
          </select>
        </div>
      </div>

      {/* File List */}
      {loading ? (
        <LoadingSpinner size="lg" className="py-20" />
      ) : files.length === 0 ? (
        <div className="card text-center py-16">
          <DocumentIcon className="h-16 w-16 text-dark-500 mx-auto mb-4" />
          <p className="text-lg text-dark-400 mb-2">No files found</p>
          <p className="text-sm text-dark-500 mb-6">
            {search ? 'Try a different search term' : 'Upload your first file to get started'}
          </p>
          <Link to="/upload" className="btn-primary inline-block">
            Upload Files
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {files.map((file) => (
            <div
              key={file.id}
              className="card flex items-center justify-between p-4 hover:border-dark-600 transition-colors"
            >
              <div className="flex items-center space-x-4 min-w-0 flex-1">
                <div className="p-2 bg-primary-600/10 rounded-lg flex-shrink-0">
                  <DocumentIcon className="h-6 w-6 text-primary-400" />
                </div>
                <div className="min-w-0 flex-1">
                  {renamingId === file.id ? (
                    <input
                      type="text"
                      className="input-field text-sm py-1"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRename(file);
                        if (e.key === 'Escape') {
                          setRenamingId(null);
                          setNewName('');
                        }
                      }}
                      autoFocus
                    />
                  ) : (
                    <p className="text-sm font-medium text-white truncate">
                      {truncateFilename(file.originalName, 50)}
                    </p>
                  )}
                  <div className="flex items-center space-x-3 mt-1">
                    <span className="text-xs text-dark-400">{formatFileSize(file.originalSize)}</span>
                    <span className="text-xs text-dark-500">&bull;</span>
                    <span className="text-xs text-dark-400">{formatDate(file.createdAt)}</span>
                    <span className="text-xs text-dark-500">&bull;</span>
                    <span className="flex items-center space-x-1 text-xs text-green-400">
                      <ShieldCheckIcon className="h-3 w-3" />
                      <span>Encrypted</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center space-x-2 ml-4">
                <button
                  onClick={() => handleDownload(file)}
                  className="p-2 text-dark-400 hover:text-primary-400 transition-colors rounded-lg hover:bg-dark-700"
                  title="Download"
                >
                  <ArrowDownTrayIcon className="h-5 w-5" />
                </button>
                <button
                  onClick={() => handleRename(file)}
                  className="p-2 text-dark-400 hover:text-yellow-400 transition-colors rounded-lg hover:bg-dark-700"
                  title="Rename"
                >
                  <PencilIcon className="h-5 w-5" />
                </button>
                <button
                  onClick={() => handleDelete(file)}
                  className="p-2 text-dark-400 hover:text-red-400 transition-colors rounded-lg hover:bg-dark-700"
                  title="Delete"
                >
                  <TrashIcon className="h-5 w-5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center space-x-4">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="btn-secondary flex items-center space-x-1 disabled:opacity-50"
          >
            <ChevronLeftIcon className="h-4 w-4" />
            <span>Previous</span>
          </button>
          <span className="text-sm text-dark-400">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="btn-secondary flex items-center space-x-1 disabled:opacity-50"
          >
            <span>Next</span>
            <ChevronRightIcon className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
