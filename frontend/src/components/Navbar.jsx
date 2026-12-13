import { Link, useNavigate } from 'react-router-dom';
import { Menu, LogOut, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import NotificationBell from './NotificationBell';
import { getRoleHomePath } from '../utils/helpers';

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const { isConnected } = useSocket();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between">
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

        )}
        <Link
          to={user ? getRoleHomePath(user.role) : '/'}
          className="flex items-center gap-2.5"
        >
          <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm">
            <Wrench className="w-5 h-5" />
          </div>

          <div>
            <span className="font-bold text-slate-900 tracking-tight text-base sm:text-lg block leading-none">
              Asset Management
            </span>

            <span className="text-[11px] text-slate-500 hidden sm:block">
              Electronics Service Platform
            </span>

          </div>

        </Link>

      </div>

      {user && (
        <div className="flex items-center gap-2.5 sm:gap-3">
          <span
            title={isConnected ? 'Live real-time updates connected' : 'Reconnecting live updates...'}
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[11px] font-semibold ${
              isConnected
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
              }`}
            />

            <span className="hidden sm:inline">
              {isConnected ? 'Live' : 'Connecting'}
            </span>

          </span>

          <NotificationBell />
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-sm font-semibold text-slate-800 leading-tight">
              {user.name}
            </span>

            <span className="text-[11px] uppercase tracking-wider font-medium text-brand-600">
              {user.role}
            </span>

          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>

          </button>

        </div>

      )}
    </header>

  );
};

export default Navbar;
