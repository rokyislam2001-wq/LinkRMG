import React from 'react';
import {
  Activity,
  BarChart3,
  Building2,
  ClipboardCheck,
  Crown,
  FileCheck2,
  Globe2,
  KeyRound,
  Layers,
  Lock,
  Settings,
  ShieldAlert,
  ShieldCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { UserProfile } from '../../types';
import { hasAnyPermission, hasPermission, isSuperAdmin } from '../../lib/rbac';

export type AdminSectionId =
  | 'overview'
  | 'factories'
  | 'suppliers'
  | 'buyers'
  | 'users'
  | 'requests'
  | 'verification'
  | 'admins'
  | 'permissions'
  | 'reports'
  | 'audit'
  | 'settings'
  | 'security';

interface NavItem {
  id: AdminSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  visible: boolean;
}

interface AdminSidebarProps {
  currentUser: UserProfile;
  activeSection: AdminSectionId;
  onSelectSection: (section: AdminSectionId) => void;
  badges: {
    factories?: number;
    suppliers?: number;
    buyers?: number;
    users?: number;
    requests?: number;
    verification?: number;
  };
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  currentUser,
  activeSection,
  onSelectSection,
  badges,
  mobileOpen,
  onCloseMobile,
}) => {
  const owner = isSuperAdmin(currentUser);

  const items: NavItem[] = [
    {
      id: 'overview',
      label: 'Overview Dashboard',
      icon: Activity,
      visible: true,
    },
    {
      id: 'factories',
      label: 'Factory Management',
      icon: Building2,
      badge: badges.factories,
      visible: hasPermission(currentUser, 'factories.view'),
    },
    {
      id: 'suppliers',
      label: 'Supplier Management',
      icon: Layers,
      badge: badges.suppliers,
      visible: hasPermission(currentUser, 'suppliers.view'),
    },
    {
      id: 'buyers',
      label: 'Buyer Management',
      icon: Globe2,
      badge: badges.buyers,
      visible: hasPermission(currentUser, 'buyers.view'),
    },
    {
      id: 'users',
      label: 'User Management',
      icon: Users,
      badge: badges.users,
      visible: hasPermission(currentUser, 'users.view'),
    },
    {
      id: 'requests',
      label: 'Registration Requests',
      icon: ClipboardCheck,
      badge: badges.requests,
      visible: hasAnyPermission(currentUser, ['factories.view', 'suppliers.view', 'buyers.view', 'documents.review']),
    },
    {
      id: 'verification',
      label: 'Verification & Certificates',
      icon: FileCheck2,
      badge: badges.verification,
      visible: hasPermission(currentUser, 'documents.review'),
    },
    {
      id: 'admins',
      label: 'Admin Management',
      icon: UserCog,
      visible: owner,
    },
    {
      id: 'permissions',
      label: 'Roles & Permissions',
      icon: KeyRound,
      visible: owner || currentUser.role === 'admin',
    },
    {
      id: 'reports',
      label: 'Reports & Analytics',
      icon: BarChart3,
      visible: hasPermission(currentUser, 'reports.view'),
    },
    {
      id: 'audit',
      label: 'Activity Logs',
      icon: ShieldCheck,
      visible: hasPermission(currentUser, 'audit_logs.view'),
    },
    {
      id: 'settings',
      label: 'Website Settings',
      icon: Settings,
      visible: hasPermission(currentUser, 'settings.manage'),
    },
    {
      id: 'security',
      label: 'Security Settings',
      icon: ShieldAlert,
      visible: owner || hasPermission(currentUser, 'security.manage'),
    },
  ];

  const roleBadge = owner
    ? { label: 'SUPER ADMIN • OWNER', cls: 'bg-lime-accent text-rmg-950', Icon: Crown }
    : currentUser.role === 'admin'
      ? { label: 'ADMIN', cls: 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30', Icon: ShieldCheck }
      : { label: 'MODERATOR', cls: 'bg-amber-400/20 text-amber-200 border border-amber-400/30', Icon: Lock };

  const content = (
    <div className="flex flex-col h-full bg-rmg-950 text-white">
      <div className="p-5 border-b border-rmg-800/80 flex items-center justify-between gap-2">
        <div>
          <div className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider ${roleBadge.cls}`}>
            <roleBadge.Icon className="w-3 h-3" />
            <span>{roleBadge.label}</span>
          </div>
          <div className="text-sm font-extrabold text-white mt-2 truncate">{currentUser.fullName}</div>
          <div className="text-[11px] text-rmg-300 truncate">{currentUser.email}</div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-rmg-300 hover:bg-rmg-800"
          aria-label="Close admin navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {items
          .filter((i) => i.visible)
          .map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-rmg-200 hover:bg-rmg-900 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-lime-accent' : 'text-rmg-400'}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                      active ? 'bg-rmg-950/50 text-lime-accent' : 'bg-rmg-800 text-rmg-100'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
      </nav>

      <div className="p-4 border-t border-rmg-800/80 text-[11px] text-rmg-300 space-y-1">
        <div className="font-bold text-white flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-lime-accent" />
          <span>Backend RBAC Enforced</span>
        </div>
        <p className="text-[10px] text-rmg-400 leading-relaxed">
          All governance operations require signed session tokens & server-side permission checks.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-68 shrink-0 rounded-3xl overflow-hidden border border-rmg-800 shadow-sm self-start sticky top-20">
        {content}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onCloseMobile} />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">{content}</div>
        </div>
      )}
    </>
  );
};
