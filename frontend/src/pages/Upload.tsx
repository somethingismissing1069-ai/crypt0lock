import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  CloudArrowUpIcon,
  DocumentIcon,
  XMarkIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import { fileService } from '../services/file.service';
import { formatFileSize } from '../utils/format';

export default function Upload() {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const navigate = useNavigate();

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const droppedFiles = Array.from(e.dataTransfer.files);
    addFiles(droppedFiles);
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      addFiles(selectedFiles);
    }
  };

  const addFiles = (newFiles: File[]) => {
    // Validate file size (100MB max)
    const maxSize = 104857600;
    const validFiles = newFiles.filter((file) => {
      if (file.size > maxSize) {
        toast.error(`${file.name} exceeds the 100MB size limit`);
        return false;
      }
      return true;
    });

    setFiles((prev) => [...prev, ...validFiles]);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      toast.warning('Please select files to upload');
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      const response = await fileService.uploadFiles(files, (p) => setProgress(p));
      if (response.success) {
        toast.success(`${files.length} file(s) encrypted and uploaded successfully!`);
        setFiles([]);
        setTimeout(() => navigate('/files'), 1500);
      }
    } catch (error: any) {
      const message = error?.response?.data?.message || 'Upload failed';
      toast.error(message);
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Upload Files</h1>
        <p className="text-dark-400 mt-1">
          Files are encrypted with AES-256 before storage
        </p>
      </div>

      {/* Drop Zone */}
      <div
        className={`border-2 border-dashed rounded-xl p-12 text-center transition-all duration-200 ${
          dragActive
            ? 'border-primary-500 bg-primary-500/5'
            : 'border-dark-600 hover:border-dark-500'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <CloudArrowUpIcon className="h-16 w-16 text-dark-400 mx-auto mb-4" />
        <p className="text-lg text-white mb-2">
          Drag and drop files here
        </p>
        <p className="text-sm text-dark-400 mb-4">or</p>
        <label className="btn-primary cursor-pointer inline-block">
          Browse Files
          <input
            type="file"
            multiple
            className="hidden"
            onChange={handleFileInput}
          />
        </label>
        <p className="text-xs text-dark-500 mt-4">
          Max file size: 100MB. Supported: Images, PDFs, Documents, Archives, Audio, Video
        </p>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">
              Selected Files ({files.length})
            </h3>
            <span className="text-sm text-dark-400">
              Total: {formatFileSize(files.reduce((sum, f) => sum + f.size, 0))}
            </span>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {files.map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="flex items-center justify-between p-3 bg-dark-700/50 rounded-lg"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <DocumentIcon className="h-6 w-6 text-primary-400 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm text-white truncate">{file.name}</p>
                    <p className="text-xs text-dark-400">{formatFileSize(file.size)}</p>
                  </div>
                </div>
                <button
                  onClick={() => removeFile(index)}
                  className="text-dark-400 hover:text-red-400 transition-colors flex-shrink-0 ml-2"
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>
            ))}
          </div>

          {/* Upload Progress */}
          {uploading && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-dark-300">Encrypting and uploading...</span>
                <span className="text-primary-400">{progress}%</span>
              </div>
              <div className="w-full bg-dark-700 rounded-full h-2">
                <div
                  className="bg-primary-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Upload Button */}
          <button
            onClick={handleUpload}
            disabled={uploading || files.length === 0}
            className="btn-primary w-full mt-4 flex items-center justify-center space-x-2"
          >
            {uploading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white" />
                <span>Encrypting & Uploading...</span>
              </>
            ) : (
              <>
                <CheckCircleIcon className="h-5 w-5" />
                <span>Encrypt & Upload ({files.length} files)</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
