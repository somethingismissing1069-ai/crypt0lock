import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { KeyIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';
import { authService } from '../services/auth.service';

export default function Settings() {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<{
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }>();

  const onChangePassword = async (data: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => {
    if (data.newPassword !== data.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setIsSubmitting(true);
    try {
      await authService.changePassword(data.currentPassword, data.newPassword);
      toast.success('Password changed successfully');
      reset();
    } catch (error: any) {
      const msg = error?.response?.data?.message || 'Failed to change password';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <h1 className="text-2xl font-bold text-white">Settings</h1>

      {/* Security Settings */}
      <div className="card">
        <div className="flex items-center space-x-3 mb-6">
          <ShieldCheckIcon className="h-6 w-6 text-primary-400" />
          <h3 className="text-lg font-semibold text-white">Security</h3>
        </div>

        <form onSubmit={handleSubmit(onChangePassword)} className="space-y-4">
          <div>
            <label className="block text-sm text-dark-300 mb-1">Current Password</label>
            <div className="relative">
              <KeyIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-dark-400" />
              <input
                type="password"
                className="input-field pl-10"
                placeholder="Enter current password"
                {...register('currentPassword', { required: 'Required' })}
              />
            </div>
            {errors.currentPassword && (
              <p className="text-red-400 text-xs mt-1">{errors.currentPassword.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm text-dark-300 mb-1">New Password</label>
            <input
              type="password"
              className="input-field"
              placeholder="Min 8 chars, uppercase, number, special"
              {...register('newPassword', {
                required: 'Required',
                minLength: { value: 8, message: 'Min 8 characters' },
              })}
            />
            {errors.newPassword && (
              <p className="text-red-400 text-xs mt-1">{errors.newPassword.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm text-dark-300 mb-1">Confirm New Password</label>
            <input
              type="password"
              className="input-field"
              placeholder="Confirm new password"
              {...register('confirmPassword', { required: 'Required' })}
            />
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Changing...' : 'Change Password'}
          </button>
        </form>
      </div>

      {/* Encryption Info */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">Encryption Information</h3>
        <div className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-dark-400">Algorithm</span>
            <span className="text-white font-mono">AES-256-CBC</span>
          </div>
          <div className="flex justify-between">
            <span className="text-dark-400">Key Length</span>
            <span className="text-white font-mono">256 bits</span>
          </div>
          <div className="flex justify-between">
            <span className="text-dark-400">IV Generation</span>
            <span className="text-white font-mono">Random per file</span>
          </div>
          <div className="flex justify-between">
            <span className="text-dark-400">Key Storage</span>
            <span className="text-white font-mono">Encrypted with master key</span>
          </div>
        </div>
      </div>
    </div>
  );
}
