import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LockClosedIcon,
  UserCircleIcon,
  ArrowRightOnRectangleIcon,
  Cog6ToothIcon,
  Squares2X2Icon,
} from '@heroicons/react/24/outline';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <nav className="bg-dark-800 border-b border-dark-700 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <LockClosedIcon className="h-8 w-8 text-primary-500" />
            <span className="text-xl font-bold text-white">CryptoLock</span>
          </Link>

          {/* Navigation */}
          <div className="flex items-center space-x-4">
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  className="flex items-center space-x-1 text-dark-300 hover:text-white transition-colors"
                >
                  <Squares2X2Icon className="h-5 w-5" />
                  <span className="hidden sm:inline">Dashboard</span>
                </Link>
                <Link
                  to="/files"
                  className="flex items-center space-x-1 text-dark-300 hover:text-white transition-colors"
                >
                  <span>Files</span>
                </Link>
                <Link
                  to="/settings"
                  className="flex items-center space-x-1 text-dark-300 hover:text-white transition-colors"
                >
                  <Cog6ToothIcon className="h-5 w-5" />
                  <span className="hidden sm:inline">Settings</span>
                </Link>
                <div className="flex items-center space-x-3 ml-4 pl-4 border-l border-dark-600">
                  <Link
                    to="/profile"
                    className="flex items-center space-x-2 text-dark-300 hover:text-white transition-colors"
                  >
                    <UserCircleIcon className="h-6 w-6" />
                    <span className="hidden sm:inline text-sm">
                      {user?.firstName}
                    </span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="text-dark-400 hover:text-red-400 transition-colors"
                    title="Logout"
                  >
                    <ArrowRightOnRectangleIcon className="h-5 w-5" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary text-sm py-2 px-4">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary text-sm py-2 px-4">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
