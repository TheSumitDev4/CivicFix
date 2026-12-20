import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Landmark,
  Menu,
  X,
  PlusCircle,
  LayoutDashboard,
  FileText,
  LogOut,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth.js';

export default function MainLayout() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    toast.success('Signed out successfully');
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-forest-50 text-forest-800'
        : 'text-slate-600 hover:text-forest-800 hover:bg-slate-100'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f7fa]">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_1px_3px_rgba(12,35,68,0.04)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-brand-800 to-brand-900 text-white flex items-center justify-center shadow-sm group-hover:from-brand-700 group-hover:to-brand-800 transition-all">
                <Landmark className="w-5 h-5" />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-civic-500 ring-2 ring-white" aria-hidden="true" />
              </div>
              <div className="leading-tight">
                <span className="text-lg font-extrabold text-brand-900 tracking-tight block">
                  CivicFix
                </span>
                <span className="text-[11px] font-medium text-slate-500 hidden sm:block">
                  Municipal Issue Platform
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              <NavLink to="/" end className={navLinkClass}>
                Home
              </NavLink>
              <NavLink to="/complaints" className={navLinkClass}>
                Public Issues
              </NavLink>
              {isAuthenticated && (
                <NavLink to="/my-complaints" className={navLinkClass}>
                  My Reports
                </NavLink>
              )}
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  Admin Portal
                </NavLink>
              )}
            </nav>

            <div className="hidden md:flex items-center gap-3">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/report"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest-700 text-white text-sm font-semibold hover:bg-forest-800 transition-colors shadow-xs"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Report Issue
                  </Link>
                  <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                    <div className="w-8 h-8 rounded-full bg-forest-100 text-forest-800 flex items-center justify-center text-xs font-bold">
                      {user.name?.charAt(0)?.toUpperCase() || <User className="w-4 h-4" />}
                    </div>
                    <div className="text-left leading-tight">
                      <p className="text-xs font-semibold text-slate-800 max-w-[120px] truncate">
                        {user.name}
                      </p>
                      <p className="text-[11px] text-slate-500 capitalize">{user.role}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleLogout}
                      title="Sign out"
                      aria-label="Sign out"
                      className="p-2 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-forest-800 hover:bg-slate-100 transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="px-4 py-2 rounded-lg bg-forest-700 text-white text-sm font-semibold hover:bg-forest-800 transition-colors shadow-xs"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              aria-controls="public-mobile-navigation"
              className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            id="public-mobile-navigation"
            aria-label="Mobile navigation"
            className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2"
          >
            <NavLink
              to="/"
              end
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive ? 'bg-forest-50 text-forest-800' : 'text-slate-700'
                }`
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/complaints"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive ? 'bg-forest-50 text-forest-800' : 'text-slate-700'
                }`
              }
            >
              Public Issues
            </NavLink>
            {isAuthenticated && (
              <>
                <NavLink
                  to="/report"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-semibold bg-forest-700 text-white"
                >
                  <PlusCircle className="w-4 h-4" />
                  Report an Issue
                </NavLink>
                <NavLink
                  to="/my-complaints"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      isActive ? 'bg-forest-50 text-forest-800' : 'text-slate-700'
                    }`
                  }
                >
                  <FileText className="w-4 h-4" />
                  My Reports
                </NavLink>
                {isAdmin && (
                  <NavLink
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-forest-800 bg-forest-50"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Admin Portal
                  </NavLink>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-700 hover:bg-rose-50 text-left"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out ({user.name})
                </button>
              </>
            )}
            {!isAuthenticated && (
              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-3 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-3 py-2.5 rounded-lg bg-forest-700 text-white text-sm font-semibold"
                >
                  Register
                </Link>
              </div>
            )}
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-white border-t border-slate-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-forest-800 text-white flex items-center justify-center">
              <Landmark className="w-4 h-4" />
            </div>
            <span className="text-sm font-bold text-forest-900">CivicFix</span>
            <span className="text-xs text-slate-500">
              Transparent Municipal Issue Tracking
            </span>
          </div>
          <div className="flex items-center gap-5 text-xs font-medium text-slate-500">
            <Link to="/complaints" className="hover:text-forest-700">
              Browse Issues
            </Link>
            <Link to="/report" className="hover:text-forest-700">
              Report Issue
            </Link>
            {isAdmin && (
              <Link to="/admin" className="hover:text-forest-700">
                Admin Dashboard
              </Link>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
