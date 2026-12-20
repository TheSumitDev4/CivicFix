import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Landmark,
  LayoutDashboard,
  ClipboardList,
  ArrowLeft,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth.js';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out from administrator portal');
    navigate('/login');
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
      isActive
        ? 'bg-brand-600 text-white shadow-sm ring-1 ring-white/10'
        : 'text-slate-300 hover:bg-brand-800/80 hover:text-white'
    }`;

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-brand-900 text-white border-r border-brand-800/60">
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <Link to="/admin" className="flex items-center gap-2.5">
          <div className="relative w-9 h-9 rounded-xl bg-brand-700 ring-1 ring-white/15 flex items-center justify-center shadow-xs">
            <Landmark className="w-5 h-5 text-white" />
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-civic-500 ring-2 ring-brand-900" aria-hidden="true" />
          </div>
          <div>
            <span className="text-base font-extrabold tracking-tight block">CivicFix</span>
            <span className="text-[11px] text-brand-200 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-civic-400" /> Admin Console
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close admin menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-brand-800 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1.5" aria-label="Admin navigation">
        <NavLink to="/admin" end onClick={() => setSidebarOpen(false)} className={linkClass}>
          <LayoutDashboard className="w-4 h-4" />
          Overview & Analytics
        </NavLink>
        <NavLink
          to="/admin/complaints"
          onClick={() => setSidebarOpen(false)}
          className={linkClass}
        >
          <ClipboardList className="w-4 h-4" />
          Manage Complaints
        </NavLink>
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2">
        <div className="px-3 py-2.5 rounded-xl bg-brand-800/70 ring-1 ring-white/10">
          <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
          <p className="text-[11px] text-brand-200 truncate">{user?.email}</p>
        </div>
        <Link
          to="/"
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-brand-800/80 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Public Portal
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-rose-200 hover:bg-rose-900/40 hover:text-white transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f5f7fa]">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div id="admin-mobile-navigation" className="w-64 h-full shadow-xl">
            <SidebarContent />
          </div>
          <div
            className="flex-1 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label="Open admin menu"
            aria-expanded={sidebarOpen}
            aria-controls="admin-mobile-navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-bold text-forest-900 text-sm">CivicFix Admin Console</span>
          <Link to="/" className="text-xs font-semibold text-forest-700">
            Public Site
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
