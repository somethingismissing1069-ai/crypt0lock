import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { UserCircleIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/user.service';
import { formatFileSize, formatDate } from '../utils/format';

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit } = useForm({
    defaultValues: {
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
    },
  });

  const onSubmit = async (data: { firstName: string; lastName: string }) => {
    setIsSubmitting(true);
    try {
      await userService.updateProfile(data);
      await refreshUser();
      toast.success('Profile updated');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <h1 className="text-2xl font-bold text-white">My Profile</h1>

      {/* User Info Card */}
      <div className="card">
        <div className="flex items-center space-x-4 mb-6">
          <div className="p-3 bg-primary-600/20 rounded-full">
            <UserCircleIcon className="h-12 w-12 text-primary-400" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-white">
              {user?.firstName} {user?.lastName}
            </h2>
            <p className="text-dark-400">{user?.email}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-dark-400">Storage Used</p>
            <p className="text-white font-medium">
              {formatFileSize(user?.storageUsed || 0)}
            </p>
          </div>
          <div>
            <p className="text-dark-400">Total Files</p>
            <p className="text-white font-medium">{user?.totalFiles || 0}</p>
          </div>
          <div>
            <p className="text-dark-400">Member Since</p>
            <p className="text-white font-medium">
              {user?.createdAt ? formatDate(user.createdAt) : 'N/A'}
            </p>
          </div>
          <div>
            <p className="text-dark-400">Email Verified</p>
            <p className={`font-medium ${user?.emailVerified ? 'text-green-400' : 'text-yellow-400'}`}>
              {user?.emailVerified ? 'Verified' : 'Not Verified'}
            </p>
          </div>
        </div>
      </div>

      {/* Edit Profile */}
      <form onSubmit={handleSubmit(onSubmit)} className="card">
        <h3 className="text-lg font-semibold text-white mb-4">Edit Profile</h3>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm text-dark-300 mb-1">First Name</label>
            <input className="input-field" {...register('firstName')} />
          </div>
          <div>
            <label className="block text-sm text-dark-300 mb-1">Last Name</label>
            <input className="input-field" {...register('lastName')} />
          </div>
        </div>
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
