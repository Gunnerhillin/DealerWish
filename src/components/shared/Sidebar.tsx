'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Heart,
  GitCompare,
  Car,
  FileSpreadsheet,
  Bell,
  Settings,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Users,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
  accent?: string;
}

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { user, profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  const navItems: NavItem[] = [
    {
      href: '/',
      label: 'Dashboard',
      icon: <LayoutDashboard size={20} />,
    },
    {
      href: '/wishes',
      label: 'Wishes',
      icon: <Heart size={20} />,
    },
    {
      href: '/customers',
      label: 'Customers',
      icon: <Users size={20} />,
    },
    {
      href: '/matches',
      label: 'Matches',
      icon: <GitCompare size={20} />,
    },
    {
      href: '/inventory',
      label: 'Inventory',
      icon: <Car size={20} />,
    },
    {
      href: '/desk-log',
      label: 'Desk Log',
      icon: <FileSpreadsheet size={20} />,
    },
    {
      href: '/sniper',
      label: 'Lead Sniper',
      icon: <Crosshair size={20} />,
      adminOnly: true,
      accent: 'red',
    },
    {
      href: '/notifications',
      label: 'Notifications',
      icon: <Bell size={20} />,
    },
    {
      href: '/settings',
      label: 'Settings',
      icon: <Settings size={20} />,
    },
  ];

  const visibleItems = navItems.filter(item => !item.adminOnly || isAdmin);

  const initials = (profile?.full_name || user?.email || 'U')
    .split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const isActive = (href: string) => {
    if (href === '/') {
      return pathname === '/';
    }
    return pathname.startsWith(href);
  };

  return (
    <aside
      className={`hidden lg:flex flex-col bg-slate-800 border-r border-slate-700 transition-all duration-300 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-slate-700">
        {!collapsed && <span className="text-white font-bold">Menu</span>}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="text-gray-400 hover:text-white transition"
        >
          {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 px-3 py-6 space-y-2 overflow-y-auto">
        {visibleItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition ${
              isActive(item.href)
                ? item.accent === 'red'
                  ? 'bg-red-600/20 text-red-400 border-l-4 border-red-400'
                  : 'bg-blue-600/20 text-blue-400 border-l-4 border-blue-400'
                : item.accent === 'red'
                  ? 'text-red-400/70 hover:bg-red-900/20 hover:text-red-300'
                  : 'text-gray-400 hover:bg-slate-700 hover:text-gray-300'
            }`}
            title={collapsed ? item.label : undefined}
          >
            <span className="flex-shrink-0">{item.icon}</span>
            {!collapsed && <span>{item.label}</span>}
          </Link>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4 border-t border-slate-700">
        <div className={`flex items-center gap-3 px-4 py-3 rounded-lg ${
          collapsed ? 'justify-center' : ''
        }`}>
          <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold text-white ${
            isAdmin
              ? 'bg-gradient-to-br from-red-400 to-red-600'
              : 'bg-gradient-to-br from-blue-400 to-blue-600'
          }`}>
            {initials}
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">
                {profile?.full_name || 'User'}
              </p>
              <p className="text-xs text-gray-400 truncate">
                {user?.email || (isAdmin ? 'Admin' : 'Salesperson')}
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
