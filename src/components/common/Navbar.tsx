import React, { useState } from 'react';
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
  Check, 
  Scale, 
  LogOut,
  ChevronDown,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { UserRole } from '../../types';

export const Navbar: React.FC = () => {
  const { currentUser, role, switchRole, logout } = useAuth();
  const { notifications, markNotificationRead, compareFactoryIds } = useData();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [roleSwitcherOpen, setRoleSwitcherOpen] = useState(false);

  // User-specific unread notifications
  const userNotifications = notifications.filter(n => !currentUser || n.userId === currentUser.id);
  const unreadCount = userNotifications.filter(n => !n.readAt).length;

  const getDashboardPath = (userRole: UserRole) => {
    switch (userRole) {
      case 'factory': return '/dashboard/factory';
      case 'buyer': return '/dashboard/buyer';
      case 'supplier': return '/dashboard/supplier';
      case 'admin': return '/dashboard/admin';
      case 'professional': return '/jobs';
      default: return '/dashboard/buyer';
    }
  };

  const getDashboardLabel = (userRole: UserRole) => {
    switch (userRole) {
      case 'factory': return 'Factory Dashboard';
      case 'buyer': return 'Buyer Portal';
      case 'supplier': return 'Supplier Portal';
      case 'admin': return 'Admin Center';
      case 'professional': return 'My Applications';
      default: return 'Portal';
    }
  };

  const rolesList: { id: UserRole; label: string; desc: string }[] = [
    { id: 'buyer', label: 'Buyer / Importer', desc: 'Sophie Miller (Nordic Apparel)' },
    { id: 'factory', label: 'Factory Owner', desc: 'Zahid Rahman (GreenThread)' },
    { id: 'supplier', label: 'Supplier / Vendor', desc: 'Alamgir (Bengal Fasteners)' },
    { id: 'professional', label: 'RMG Professional', desc: 'Tanvir Ahmed (Merchandiser)' },
    { id: 'admin', label: 'Platform Admin', desc: 'Kamal Hossain (Full Control)' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-rmg-900 text-white shadow-md border-b border-rmg-800">
      {/* Top micro bar for quick demo role switching */}
      <div className="bg-rmg-950/80 px-4 py-1.5 text-xs border-b border-rmg-800/60 hidden sm:flex items-center justify-between">
        <div className="flex items-center gap-2 text-rmg-200">
          <span className="inline-flex items-center gap-1 font-semibold text-lime-accent">
            <Sparkles className="w-3.5 h-3.5" />
            Active Role:
          </span>
          <span className="font-bold text-white uppercase tracking-wider">{role}</span>
          <span className="text-rmg-400">({currentUser?.fullName} — {currentUser?.companyName})</span>
        </div>

        <div className="flex items-center gap-1">
          <span className="text-gray-400 mr-1">Switch persona:</span>
          {rolesList.map(r => (
            <button
              key={r.id}
              onClick={() => switchRole(r.id)}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                role === r.id 
                  ? 'bg-lime-accent text-rmg-950 font-bold' 
                  : 'bg-rmg-800/80 text-rmg-200 hover:bg-rmg-700 hover:text-white'
              }`}
            >
              {r.id.charAt(0).toUpperCase() + r.id.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-lime-accent text-rmg-900 flex items-center justify-center font-black text-xl shadow-sm group-hover:scale-105 transition-transform">
              L
            </div>
            <div>
              <div className="flex items-center gap-1.5 leading-none">
                <span className="font-extrabold text-xl tracking-tight text-white">Loomatrix</span>
                <span className="text-[10px] bg-rmg-800 text-lime-accent px-1.5 py-0.5 rounded font-mono font-bold">LinkRMG</span>
              </div>
              <p className="text-[10.5px] text-rmg-200 font-medium tracking-tight mt-0.5">Connecting Bangladesh's RMG Ecosystem</p>
            </div>
          </Link>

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
            <div className="relative">
              <button 
                onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                className="relative p-2 rounded-lg text-rmg-200 hover:text-white hover:bg-rmg-800 transition-colors"
                aria-label="View notifications"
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

            {/* Dashboard Button */}
            <Link
              to={getDashboardPath(role)}
              className="bg-rmg-800 hover:bg-rmg-700 text-white font-semibold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 border border-rmg-700 transition-colors shadow-sm"
            >
              <ShieldCheck className="w-4 h-4 text-lime-accent" />
              <span>{getDashboardLabel(role)}</span>
            </Link>

            {/* Role dropdown for profile */}
            <div className="relative">
              <button
                onClick={() => setRoleSwitcherOpen(!roleSwitcherOpen)}
                className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-rmg-800 transition-colors text-xs text-left"
              >
                <img 
                  src={currentUser?.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"} 
                  alt="avatar" 
                  className="w-8 h-8 rounded-full object-cover border border-rmg-600"
                />
                <ChevronDown className="w-3.5 h-3.5 text-rmg-300" />
              </button>

              {roleSwitcherOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-2xl border border-gray-100 text-gray-900 py-2 z-50">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <div className="font-bold text-sm text-gray-900">{currentUser?.fullName}</div>
                    <div className="text-xs text-gray-500 truncate">{currentUser?.email}</div>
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
          <div className="p-3 bg-rmg-950 rounded-xl">
            <div className="text-xs text-rmg-300 font-medium mb-1">Switch Persona:</div>
            <div className="grid grid-cols-2 gap-1.5">
              {rolesList.map(r => (
                <button
                  key={r.id}
                  onClick={() => {
                    switchRole(r.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-2 py-1.5 rounded text-xs text-left font-medium ${
                    role === r.id ? 'bg-lime-accent text-rmg-950 font-bold' : 'bg-rmg-800 text-rmg-200'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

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
              to={getDashboardPath(role)}
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center bg-lime-accent text-rmg-950 font-bold py-2.5 rounded-xl text-sm"
            >
              Go to {getDashboardLabel(role)}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
