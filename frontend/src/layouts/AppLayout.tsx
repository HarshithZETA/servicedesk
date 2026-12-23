import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Ticket,
  Layers,
  PlusCircle,
  ShoppingBag,
  AlertOctagon,
  GitBranch,
  Users,
  UserCog,
  BarChart3,
  Clock,
  ShieldCheck,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  LogOut,
  Search,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { notificationApi } from '../api/services';
import type { NotificationItem, RoleName } from '../types';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: RoleName[];
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'EMPLOYEE', 'USER'] },
  { to: '/my-tickets', label: 'My Tickets', icon: Ticket, roles: ['ADMIN', 'EMPLOYEE', 'USER'] },
  { to: '/all-tickets', label: 'All Tickets', icon: Layers, roles: ['ADMIN', 'EMPLOYEE'] },
  { to: '/tickets/new', label: 'Create Ticket', icon: PlusCircle, roles: ['ADMIN', 'EMPLOYEE', 'USER'] },
  { to: '/service-catalog', label: 'Service Catalog', icon: ShoppingBag, roles: ['ADMIN', 'EMPLOYEE', 'USER'] },
  { to: '/problems', label: 'Problem Management', icon: AlertOctagon, roles: ['ADMIN', 'EMPLOYEE'] },
  { to: '/changes', label: 'Change Management', icon: GitBranch, roles: ['ADMIN', 'EMPLOYEE'] },
  { to: '/employees', label: 'Employees', icon: Users, roles: ['ADMIN', 'EMPLOYEE'] },
  { to: '/users', label: 'User Management', icon: UserCog, roles: ['ADMIN'] },
  { to: '/reports', label: 'Reports', icon: BarChart3, roles: ['ADMIN'] },
  { to: '/sla', label: 'SLA Management', icon: Clock, roles: ['ADMIN'] },
  { to: '/audit-logs', label: 'Audit Logs', icon: ShieldCheck, roles: ['ADMIN'] },
  { to: '/settings', label: 'Settings', icon: Settings, roles: ['ADMIN', 'EMPLOYEE', 'USER'] },
];

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [quickSearch, setQuickSearch] = useState('');

  const visibleNav = NAV_ITEMS.filter((item) => user && item.roles.includes(user.role));

  const loadNotifications = async () => {
    try {
      const data = await notificationApi.list();
      setNotifications(data.items);
      setUnreadCount(data.unreadCount);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadNotifications();
    const id = setInterval(loadNotifications, 45000);
    return () => clearInterval(id);
  }, []);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickSearch.trim()) return;
    const target = user?.role === 'USER' ? '/my-tickets' : '/all-tickets';
    navigate(`${target}?search=${encodeURIComponent(quickSearch.trim())}`);
    setQuickSearch('');
  };

  const handleMarkRead = async (n: NotificationItem) => {
    if (!n.read) {
      await notificationApi.markRead(n.id);
      loadNotifications();
    }
    setNotifOpen(false);
    if (n.ticketId) navigate(`/tickets/${n.ticketId}`);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-navy-900 text-slate-300 border-r border-navy-800 transition-all duration-200 shrink-0 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-navy-800">
          <Link to="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-brand-600 text-white font-bold flex items-center justify-center shrink-0 text-sm">
              ND
            </div>
            {!collapsed && (
              <div className="leading-tight">
                <p className="text-white font-bold text-sm tracking-tight">NexDesk</p>
                <p className="text-[11px] text-slate-400">Enterprise ITSM</p>
              </div>
            )}
          </Link>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-navy-800"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 py-4 px-2.5 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                  }`
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-navy-800">
          <div className={`flex items-center gap-2.5 ${collapsed ? 'justify-center' : ''}`}>
            <div className="w-8 h-8 rounded-full bg-navy-700 text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {user?.fullName.slice(0, 2).toUpperCase()}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">{user?.fullName}</p>
                <p className="text-[11px] text-slate-400 truncate">{user?.role}</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/60" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 max-w-[80vw] bg-navy-900 text-slate-300 flex flex-col z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-navy-800">
              <span className="text-white font-bold">NexDesk ITSM</span>
              <button onClick={() => setMobileOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                        isActive ? 'bg-brand-600 text-white' : 'text-slate-300 hover:bg-navy-800'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 flex-1 max-w-lg">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <form onSubmit={handleQuickSearch} className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search tickets by number (INC10001) or keyword..."
                className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
              />
            </form>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-100">
              {user?.role}
            </span>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-slate-200 shadow-xl z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">Notifications</span>
                    <span className="text-xs text-slate-400">{unreadCount} unread</span>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => handleMarkRead(n)}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                            !n.read ? 'bg-brand-50/40' : ''
                          }`}
                        >
                          <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
