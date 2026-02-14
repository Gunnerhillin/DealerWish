'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Car, Menu, X, LogOut, Settings } from 'lucide-react';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { useAuth } from '@/hooks/useAuth';

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const { user, profile, signOut } = useAuth();
  const isAdmin = profile?.role === 'admin';

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const navLinks = [
    { href: '/', label: 'Dashboard' },
    { href: '/wishes', label: 'Wishes' },
    { href: '/customers', label: 'Customers' },
    { href: '/matches', label: 'Matches' },
    { href: '/inventory', label: 'Inventory' },
    { href: '/desk-log', label: 'Desk Log' },
    ...(isAdmin ? [{ href: '/sniper', label: 'Lead Sniper' }] : []),
  ];

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  const initials = (profile?.full_name || user?.email || 'U')
    .split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const firstName = profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'there';

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const handleSignOut = async () => {
    setProfileOpen(false);
    await signOut();
  };

  return (
    <nav className="bg-slate-800 border-b border-slate-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left - Logo */}
          <Link href="/" className="flex items-center gap-2 text-white font-bold text-xl hover:text-gray-300 transition">
            <Car className="w-6 h-6 text-blue-400" />
            <span>DealerWish</span>
          </Link>

          {/* Center - Nav Links (Desktop) */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium transition ${
                  isActive(link.href)
                    ? link.href === '/sniper'
                      ? 'text-red-400 border-b-2 border-red-400 pb-4'
                      : 'text-blue-400 border-b-2 border-blue-400 pb-4'
                    : link.href === '/sniper'
                      ? 'text-red-400/70 hover:text-red-300 pb-4'
                      : 'text-gray-400 hover:text-gray-300 pb-4'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right - Notifications + Profile */}
          <div className="flex items-center gap-3">
            <NotificationBell />

            {/* Profile dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 hover:opacity-80 transition"
              >
                <div className="hidden sm:block text-right mr-1">
                  <p className="text-xs text-slate-400 leading-tight">{getGreeting()},</p>
                  <p className="text-sm font-semibold text-white leading-tight">{firstName}</p>
                </div>
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white ${
                  isAdmin
                    ? 'bg-gradient-to-br from-red-400 to-red-600'
                    : 'bg-gradient-to-br from-blue-400 to-blue-600'
                }`}>
                  {initials}
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden">
                  {/* User info header */}
                  <div className="px-4 py-4 border-b border-slate-700">
                    <div className="flex items-center gap-3">
                      <div className={`w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0 ${
                        isAdmin
                          ? 'bg-gradient-to-br from-red-400 to-red-600'
                          : 'bg-gradient-to-br from-blue-400 to-blue-600'
                      }`}>
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-white font-semibold text-sm truncate">
                          {profile?.full_name || 'User'}
                        </p>
                        <p className="text-slate-400 text-xs truncate">
                          {user?.email || ''}
                        </p>
                        {isAdmin && (
                          <span className="inline-block mt-1 text-xs bg-red-600/20 text-red-400 px-2 py-0.5 rounded-full font-medium">
                            Admin
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Menu items */}
                  <div className="py-1">
                    <Link
                      href="/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-700/60 hover:text-white transition"
                    >
                      <Settings className="w-4 h-4" />
                      Settings
                    </Link>
                    <button
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 transition"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden text-gray-400 hover:text-white"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden pb-4 space-y-2">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`block px-4 py-2 rounded-lg text-sm font-medium transition ${
                  isActive(link.href)
                    ? 'bg-blue-600/20 text-blue-400'
                    : link.href === '/sniper'
                      ? 'text-red-400/70 hover:bg-slate-700 hover:text-red-300'
                      : 'text-gray-400 hover:bg-slate-700 hover:text-gray-300'
                }`}
                onClick={() => setMobileMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}
