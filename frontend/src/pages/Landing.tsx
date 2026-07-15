import { Link } from 'react-router-dom';
import {
  LockClosedIcon,
  ShieldCheckIcon,
  CloudArrowUpIcon,
  BoltIcon,
  ServerIcon,
  KeyIcon,
} from '@heroicons/react/24/outline';

const features = [
  {
    icon: LockClosedIcon,
    title: 'AES-256 Encryption',
    description: 'Every file is encrypted with military-grade AES-256 encryption with unique keys and random IVs.',
  },
  {
    icon: ShieldCheckIcon,
    title: 'Zero-Knowledge Security',
    description: 'Your files are encrypted before storage. We never store or access plaintext files.',
  },
  {
    icon: CloudArrowUpIcon,
    title: 'Secure Upload & Download',
    description: 'Drag and drop files, upload multiple files at once, and download securely decrypted files.',
  },
  {
    icon: BoltIcon,
    title: 'Fast & Reliable',
    description: 'Stream-based encryption for large files without memory issues. Built for performance.',
  },
  {
    icon: ServerIcon,
    title: 'Enterprise Ready',
    description: 'Audit logging, rate limiting, session management, and production-grade security.',
  },
  {
    icon: KeyIcon,
    title: 'JWT Authentication',
    description: 'Secure authentication with refresh token rotation, password hashing, and session control.',
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 lg:py-32">
        <div className="absolute inset-0 bg-gradient-to-br from-primary-900/20 to-dark-900" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex justify-center mb-8">
            <div className="p-4 bg-primary-600/20 rounded-2xl">
              <LockClosedIcon className="h-16 w-16 text-primary-400" />
            </div>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-7xl font-extrabold text-white mb-6">
            Secure Your Files with
            <span className="text-primary-400 block">Military-Grade Encryption</span>
          </h1>
          <p className="text-lg sm:text-xl text-dark-300 max-w-3xl mx-auto mb-10">
            CryptoLock provides AES-256 encryption for every file you upload. Your data is encrypted
            before storage and decrypted only when you need it. No one else can access your files.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="btn-primary text-lg px-8 py-3">
              Get Started Free
            </Link>
            <Link to="/login" className="btn-secondary text-lg px-8 py-3">
              Sign In
            </Link>
          </div>
          <p className="mt-4 text-sm text-dark-400">
            No credit card required. 5GB free storage.
          </p>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-dark-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Enterprise-Grade Security
            </h2>
            <p className="text-dark-300 max-w-2xl mx-auto">
              Every feature is built with security as the top priority. Your files are protected
              at every step.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="card hover:border-primary-500/50 transition-all duration-300 hover:shadow-lg hover:shadow-primary-500/5"
              >
                <div className="p-3 bg-primary-600/10 rounded-lg inline-block mb-4">
                  <feature.icon className="h-6 w-6 text-primary-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-dark-400 text-sm leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Secure Your Files?
          </h2>
          <p className="text-dark-300 mb-8">
            Join thousands of users who trust CryptoLock to protect their sensitive data.
          </p>
          <Link to="/register" className="btn-primary text-lg px-8 py-3">
            Create Your Account
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-dark-700 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center">
          <div className="flex items-center space-x-2 mb-4 sm:mb-0">
            <LockClosedIcon className="h-5 w-5 text-primary-500" />
            <span className="font-semibold text-white">CryptoLock</span>
          </div>
          <p className="text-sm text-dark-400">
            &copy; {new Date().getFullYear()} CryptoLock. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
