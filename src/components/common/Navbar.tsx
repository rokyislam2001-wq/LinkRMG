import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Building2, 
  Layers, 
  FileText, 
  Briefcase, 
  Bell, 
  Menu, 
  X, 
  TrendingUp, 
  ShieldCheck, 
  Scale, 
  LogOut,
  ChevronDown,
  UserPlus,
  LogIn
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { UserRole } from '../../types';
import { BrandLogo } from './BrandLogo';

export const Navbar: React.FC = () => {
  const { currentUser, role, logout } = useAuth();
  const { notifications, markNotificationRead, compareFactoryIds } = useData();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [roleSwitcherOpen, setRoleSwitcherOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside or pressing Escape
  useEffect(() => {
    if (!notifDropdownOpen && !roleSwitcherOpen) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;

      if (notifDropdownOpen && notifRef.current && !notifRef.current.contains(target)) {
        setNotifDropdownOpen(false);
      }
      if (roleSwitcherOpen && userMenuRef.current && !userMenuRef.current.contains(target)) {
        setRoleSwitcherOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotifDropdownOpen(false);
        setRoleSwitcherOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [notifDropdownOpen, roleSwitcherOpen]);

  // Close dropdowns on route change
  useEffect(() => {
    setNotifDropdownOpen(false);
    setRoleSwitcherOpen(false);
  }, [location.pathname]);

  // User-specific unread notifications
  const userNotifications = notifications.filter(n => !currentUser || n.userId === currentUser.id);
  const unreadCount = userNotifications.filter(n => !n.readAt).length;

  const getDashboardPath = (userRole: UserRole) => {
    switch (userRole) {
      case 'factory': return '/dashboard/factory';
      case 'buyer': return '/dashboard/buyer';
      case 'supplier': return '/dashboard/supplier';
      case 'super_admin':
      case 'admin':
      case 'moderator':
        return '/admin';
      case 'professional': return '/jobs';
      default: return '/dashboard/buyer';
    }
  };

  const getDashboardLabel = (userRole: UserRole) => {
    switch (userRole) {
      case 'factory': return 'Factory Dashboard';
      case 'buyer': return 'Buyer Portal';
      case 'supplier': return 'Supplier Portal';
      case 'super_admin': return 'Super Admin Console';
      case 'admin': return 'Admin Console';
      case 'moderator': return 'Moderation Desk';
      case 'professional': return 'My Applications';
      default: return 'Portal';
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-rmg-900 text-white shadow-md border-b border-rmg-800">
      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18">
          {/* Brand Logo */}
          <BrandLogo size="md" theme="dark" />

          {/* Desktop Navlinks */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-rmg-100">
            <Link 
              to="/factories" 
              className={`hover:text-lime-accent transition-colors flex items-center gap-1.5 ${
                location.pathname.startsWith('/factories') ? 'text-lime-accent font-semibold' : ''
              }`}
            >
              <Building2 className="w-4 h-4" />
              Find Factories
            </Link>

            <Link 
              to="/suppliers" 
              className={`hover:text-lime-accent transition-colors flex items-center gap-1.5 ${
                location.pathname.startsWith('/suppliers') ? 'text-lime-accent font-semibold' : ''
              }`}
            >
              <Layers className="w-4 h-4" />
              Suppliers
            </Link>

            <Link 
              to="/rfqs" 
              className={`hover:text-lime-accent transition-colors flex items-center gap-1.5 ${
                location.pathname.startsWith('/rfqs') ? 'text-lime-accent font-semibold' : ''
              }`}
            >
              <FileText className="w-4 h-4" />
              RFQ Marketplace
            </Link>

            <Link 
              to="/jobs" 
              className={`hover:text-lime-accent transition-colors flex items-center gap-1.5 ${
                location.pathname.startsWith('/jobs') ? 'text-lime-accent font-semibold' : ''
              }`}
            >
              <Briefcase className="w-4 h-4" />
              RMG Jobs
            </Link>

            <Link 
              to="/insights" 
              className={`hover:text-lime-accent transition-colors flex items-center gap-1.5 ${
                location.pathname.startsWith('/insights') ? 'text-lime-accent font-semibold' : ''
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              Industry Insights
            </Link>
          </nav>

          {/* Actions: Compare Pill, Notifications, Dashboard Button */}
          <div className="hidden sm:flex items-center gap-3">
            {/* Compare Bar Trigger */}
            {compareFactoryIds.length > 0 && (
              <Link 
                to="/factories?view=compare" 
                className="bg-lime-accent text-rmg-950 font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 shadow-sm animate-pulse"
              >
                <Scale className="w-3.5 h-3.5" />
                Compare ({compareFactoryIds.length})
              </Link>
            )}

            {/* Notifications Dropdown */}
            <div ref={notifRef} className="relative">
              <button 
                onClick={() => {
                  setNotifDropdownOpen(prev => !prev);
                  setRoleSwitcherOpen(false);
                }}
                className="relative p-2 rounded-lg text-rmg-200 hover:text-white hover:bg-rmg-800 transition-colors"
                aria-label="View notifications"
                aria-expanded={notifDropdownOpen}
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifDropdownOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-2xl border border-gray-100 text-gray-900 py-2 z-50 animate-in fade-in zoom-in-95">
                  <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between">
                    <span className="font-bold text-sm text-gray-800">Notifications</span>
                    <span className="text-xs bg-rmg-100 text-rmg-800 font-semibold px-2 py-0.5 rounded-full">
                      {unreadCount} unread
                    </span>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-gray-50">
                    {userNotifications.length === 0 ? (
                      <div className="p-4 text-center text-xs text-gray-500">
                        No notifications yet.
                      </div>
                    ) : (
                      userNotifications.map(n => (
                        <div 
                          key={n.id} 
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifDropdownOpen(false);
                          }}
                          className={`p-3 text-xs hover:bg-gray-50 cursor-pointer transition-colors ${
                            !n.readAt ? 'bg-emerald-50/60 font-medium' : ''
                          }`}
                        >
                          <div className="font-semibold text-gray-900 mb-0.5">{n.title}</div>
                          <div className="text-gray-600 line-clamp-2">{n.message}</div>
                          <div className="text-[10px] text-gray-400 mt-1">
                            {new Date(n.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Dashboard Button or Sign In / Sign Up */}
            {currentUser ? (
              <>
                <Link
                  to={getDashboardPath(role)}
                  className="bg-rmg-800 hover:bg-rmg-700 text-white font-semibold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 border border-rmg-700 transition-colors shadow-sm"
                >
                  <ShieldCheck className="w-4 h-4 text-lime-accent" />
                  <span>{getDashboardLabel(role)}</span>
                </Link>

                {/* Role dropdown for profile */}
                <div ref={userMenuRef} className="relative">
                  <button
                    onClick={() => {
                      setRoleSwitcherOpen(prev => !prev);
                      setNotifDropdownOpen(false);
                    }}
                    className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-rmg-800 transition-colors text-xs text-left"
                    aria-label="User menu"
                    aria-expanded={roleSwitcherOpen}
                  >
                    <img
                      src={currentUser.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"}
                      alt="avatar"
                      className="w-8 h-8 rounded-full object-cover border border-rmg-600"
                    />
                    <ChevronDown className="w-3.5 h-3.5 text-rmg-300" />
                  </button>

                  {roleSwitcherOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-2xl border border-gray-100 text-gray-900 py-2 z-50">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <div className="font-bold text-sm text-gray-900">{currentUser.fullName}</div>
                        <div className="text-xs text-gray-500 truncate">{currentUser.email}</div>
                        <div className="mt-1 inline-block text-[11px] font-semibold bg-rmg-100 text-rmg-800 px-2 py-0.5 rounded uppercase">
                          {role}
                        </div>
                      </div>

                      <div className="py-1">
                        <Link
                          to={getDashboardPath(role)}
                          onClick={() => setRoleSwitcherOpen(false)}
                          className="block px-4 py-2 text-xs text-gray-700 hover:bg-gray-100 font-medium"
                        >
                          Open Dashboard
                        </Link>
                        {(role === 'factory' || role === 'admin' || role === 'super_admin') && (
                          <Link
                            to="/factories/register"
                            onClick={() => setRoleSwitcherOpen(false)}
                            className="block px-4 py-2 text-xs text-emerald-800 hover:bg-emerald-50 font-bold"
                          >
                            Factory Registration
                          </Link>
                        )}
                        {(role === 'supplier' || role === 'admin' || role === 'super_admin') && (
                          <Link
                            to="/suppliers/register"
                            onClick={() => setRoleSwitcherOpen(false)}
                            className="block px-4 py-2 text-xs text-emerald-700 hover:bg-emerald-50 font-bold"
                          >
                            Supplier Registration
                          </Link>
                        )}
                        <Link
                          to="/signup"
                          onClick={() => setRoleSwitcherOpen(false)}
                          className="block px-4 py-2 text-xs text-rmg-800 hover:bg-gray-100 font-semibold"
                        >
                          Create New Account
                        </Link>
                        <Link
                          to="/login"
                          onClick={() => setRoleSwitcherOpen(false)}
                          className="block px-4 py-2 text-xs text-gray-700 hover:bg-gray-100 font-medium"
                        >
                          Sign in with another account
                        </Link>
                      </div>

                      <div className="border-t border-gray-100 pt-1">
                        <button
                          onClick={() => {
                            logout();
                            setRoleSwitcherOpen(false);
                          }}
                          className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 font-semibold flex items-center gap-1.5"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="text-rmg-100 hover:text-white font-semibold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 hover:bg-rmg-800 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In</span>
                </Link>
                <Link
                  to="/signup"
                  className="bg-lime-accent hover:bg-lime-300 text-rmg-950 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Sign Up</span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile hamburger button */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-rmg-200 hover:text-white hover:bg-rmg-800 focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-rmg-900 border-t border-rmg-800 px-4 pt-3 pb-6 space-y-3">
          <div className="space-y-1">
            <Link
              to="/factories"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-sm text-rmg-100 hover:bg-rmg-800 rounded-lg"
            >
              <Building2 className="w-4 h-4 text-lime-accent" />
              Find Factories
            </Link>
            <Link
              to="/suppliers"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-sm text-rmg-100 hover:bg-rmg-800 rounded-lg"
            >
              <Layers className="w-4 h-4 text-lime-accent" />
              Suppliers
            </Link>
            <Link
              to="/rfqs"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-sm text-rmg-100 hover:bg-rmg-800 rounded-lg"
            >
              <FileText className="w-4 h-4 text-lime-accent" />
              RFQ Marketplace
            </Link>
            <Link
              to="/jobs"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-sm text-rmg-100 hover:bg-rmg-800 rounded-lg"
            >
              <Briefcase className="w-4 h-4 text-lime-accent" />
              RMG Jobs
            </Link>
            <Link
              to="/insights"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-sm text-rmg-100 hover:bg-rmg-800 rounded-lg"
            >
              <TrendingUp className="w-4 h-4 text-lime-accent" />
              Industry Insights
            </Link>
          </div>

          <div className="pt-2 border-t border-rmg-800 flex flex-col gap-2">
            <Link
              to="/suppliers/register"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs border border-emerald-600"
            >
              Supplier Registration
            </Link>
            {currentUser ? (
              <>
                <Link
                  to={getDashboardPath(role)}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center bg-lime-accent text-rmg-950 font-bold py-2.5 rounded-xl text-sm"
                >
                  Go to {getDashboardLabel(role)}
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center bg-rmg-800 text-white font-semibold py-2 rounded-xl text-xs border border-rmg-700"
                >
                  Create New Account
                </Link>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center bg-rmg-800 text-white font-semibold py-2.5 rounded-xl text-xs border border-rmg-700"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center bg-lime-accent text-rmg-950 font-bold py-2.5 rounded-xl text-xs"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
