import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { EnvelopeIcon, LockClosedIcon } from '@heroicons/react/24/outline';
import { authService } from '../services/auth.service';

export default function ForgotPassword() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<{ email: string }>();

  const onSubmit = async (data: { email: string }) => {
    setIsSubmitting(true);
    try {
      await authService.forgotPassword(data.email);
      setSent(true);
      toast.success('If the email exists, a reset link has been sent');
    } catch {
      toast.error('Something went wrong');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-primary-600/20 rounded-xl">
              <LockClosedIcon className="h-10 w-10 text-primary-400" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white">Forgot Password</h1>
          <p className="text-dark-400 mt-2">Enter your email to receive a reset link</p>
        </div>

        {sent ? (
          <div className="card text-center">
            <EnvelopeIcon className="h-12 w-12 text-primary-400 mx-auto mb-4" />
            <p className="text-white mb-2">Check your email</p>
            <p className="text-dark-400 text-sm">
              If an account exists with that email, we've sent password reset instructions.
            </p>
            <Link to="/login" className="btn-primary mt-6 inline-block">
              Back to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="card space-y-5">
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1.5">Email</label>
              <div className="relative">
                <EnvelopeIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-dark-400" />
                <input
                  type="email"
                  className="input-field pl-10"
                  placeholder="you@example.com"
                  {...register('email', { required: 'Email is required' })}
                />
              </div>
              {errors.email && <p className="text-red-400 text-sm mt-1">{errors.email.message}</p>}
            </div>
            <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
              {isSubmitting ? 'Sending...' : 'Send Reset Link'}
            </button>
            <p className="text-center text-sm text-dark-400">
              <Link to="/login" className="text-primary-400 hover:text-primary-300">
                Back to Login
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
