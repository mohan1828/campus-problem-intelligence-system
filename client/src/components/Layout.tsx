import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useStore } from '../store/useStore';
import {
  LayoutDashboard,
  Map,
  Network,
  LogOut,
  Bell,
  Fingerprint,
  Waves,
  BarChart,
  User,
  Wrench,
  Menu,
  X,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const ADMIN_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/twin', label: 'Campus Map', icon: Map },
  { path: '/clusters', label: 'Problem Groups', icon: Network },
  { path: '/dna', label: 'Root Cause Analysis', icon: Fingerprint },
  { path: '/impact', label: 'Impact Prediction', icon: Waves },
  { path: '/analytics', label: 'Analytics', icon: BarChart },
];

const STUDENT_ITEMS = [{ path: '/student', label: 'Student Portal', icon: User }];

const STAFF_ITEMS = [{ path: '/staff', label: 'Staff Portal', icon: Wrench }];

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout, complaints, isSyncing, syncError, fetchGlobalState } = useStore();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems =
    user?.role === 'ADMIN'
      ? ADMIN_ITEMS
      : user?.role === 'STUDENT'
      ? STUDENT_ITEMS
      : STAFF_ITEMS;

  const activeCount = complaints.filter((c) => c.status !== 'RESOLVED').length;

  const currentNav = navItems.find((item) => location.pathname.startsWith(item.path));
  const headerTitle = currentNav?.label || location.pathname.split('/')[1] || 'Dashboard';

  const SidebarContent = () => (
    <>
      <div className="p-6 flex items-center justify-between">
        <h2 className="text-xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
          Campus Intelligence
        </h2>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 text-muted-foreground"
          aria-label="Close navigation menu"
        >
          <X size={20} />
        </button>
      </div>

      <nav className="flex-1 px-4 space-y-2 mt-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname.startsWith(item.path);

          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                'flex items-center space-x-3 px-4 py-3 rounded-xl transition-all',
                isActive
                  ? 'bg-primary/15 text-primary border border-primary/25'
                  : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
              )}
            >
              <Icon size={20} />
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/5 border border-white/5 shadow-lg">
          <div className="min-w-0 pr-2">
            {user?.role === 'STUDENT' ? (
              <>
                <p className="text-sm font-bold font-mono tracking-wider truncate">
                  {user?.registerNumber || user?.name}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">
                  {user?.department}
                  {user?.year ? ` • Year ${user.year}` : ''}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-bold truncate capitalize">{user?.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">
                  {user?.department || user?.role}
                </p>
              </>
            )}
          </div>
          <button
            onClick={() => logout()}
            title="Sign Out"
            className="p-2 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 border-r border-white/10 flex-col shrink-0 bg-card/40">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-card border-r border-white/10 flex flex-col z-10 h-full">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 relative">
        <header className="h-16 border-b border-white/10 flex items-center justify-between px-4 sm:px-8 bg-background/80 backdrop-blur-xl z-20 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-white/10 text-muted-foreground"
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <h1 className="text-lg sm:text-xl font-semibold truncate">{headerTitle}</h1>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => fetchGlobalState()}
              disabled={isSyncing}
              title="Refresh Live Data"
              className="p-2 rounded-full hover:bg-white/5 text-muted-foreground hover:text-white transition-colors disabled:opacity-50"
            >
              <RefreshCw size={18} className={isSyncing ? 'animate-spin text-primary' : ''} />
            </button>
            <div className="relative p-2 rounded-full hover:bg-white/5" title={`${activeCount} active complaint(s)`}>
              <Bell size={20} />
              {activeCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {activeCount}
                </span>
              )}
            </div>
          </div>
        </header>

        {syncError && (
          <div className="bg-red-500/15 border-b border-red-500/30 px-6 py-2.5 flex items-center justify-between text-xs text-red-300">
            <span className="flex items-center gap-2">
              <AlertCircle size={14} /> {syncError}
            </span>
            <button
              onClick={() => fetchGlobalState()}
              className="underline font-semibold hover:text-white"
            >
              Retry
            </button>
          </div>
        )}

        <div className="flex-1 overflow-auto p-4 sm:p-8 scrollbar-thin">{children}</div>
      </main>
    </div>
  );
}
