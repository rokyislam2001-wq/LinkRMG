import { AdminPermission, UserProfile, UserRole } from '../types';

export const OWNER_EMAIL = 'rokyislam2001@gmail.com';
export const SECONDARY_ADMIN_EMAIL = 'mtiash6@gmail.com';

export interface PermissionDefinition {
  key: AdminPermission;
  label: string;
  group: string;
  description: string;
  superAdminOnly?: boolean;
  moderatorEligible?: boolean;
}

export const PERMISSION_DEFINITIONS: PermissionDefinition[] = [
  { key: 'factories.view', label: 'View Factories', group: 'Factories', description: 'Inspect factory profiles, capabilities, and machinery', moderatorEligible: true },
  { key: 'factories.approve', label: 'Approve Factories', group: 'Factories', description: 'Verify and approve factory applications' },
  { key: 'factories.reject', label: 'Reject Factories', group: 'Factories', description: 'Reject or suspend factory registrations' },
  { key: 'factories.edit', label: 'Edit Factories', group: 'Factories', description: 'Edit factory metadata and internal notes' },
  { key: 'factories.delete', label: 'Delete Factories', group: 'Factories', description: 'Permanently delete factory records' },

  { key: 'suppliers.view', label: 'View Suppliers', group: 'Suppliers', description: 'Inspect supplier registrations and catalogs', moderatorEligible: true },
  { key: 'suppliers.approve', label: 'Approve/Reject Suppliers', group: 'Suppliers', description: 'Approve, reject, or suspend supplier accounts' },
  { key: 'suppliers.edit', label: 'Edit Suppliers', group: 'Suppliers', description: 'Edit supplier records and notes' },
  { key: 'suppliers.delete', label: 'Delete Suppliers', group: 'Suppliers', description: 'Delete supplier records' },

  { key: 'buyers.view', label: 'View Buyers', group: 'Buyers', description: 'View buyer profiles and sourcing activity', moderatorEligible: true },
  { key: 'buyers.approve', label: 'Verify Buyers', group: 'Buyers', description: 'Approve, reject, or suspend buyer verification' },
  { key: 'buyers.edit', label: 'Edit Buyers', group: 'Buyers', description: 'Edit buyer metadata and internal notes' },

  { key: 'users.view', label: 'View Users', group: 'Users', description: 'View registered platform user directory', moderatorEligible: true },
  { key: 'users.edit', label: 'Edit Users', group: 'Users', description: 'Edit non-admin user profiles and notes' },
  { key: 'users.suspend', label: 'Suspend/Activate Users', group: 'Users', description: 'Suspend or reactivate regular user accounts' },
  { key: 'users.delete', label: 'Delete Users', group: 'Users', description: 'Safely delete non-admin user accounts' },

  { key: 'documents.review', label: 'Review Documents & Certs', group: 'Compliance', description: 'Inspect private compliance files, notes, and certificates', moderatorEligible: true },
  { key: 'content.manage', label: 'Manage Content & Marketplace', group: 'Marketplace', description: 'Moderate RFQs, job listings, and inquiries' },
  { key: 'reports.view', label: 'View Reports & Analytics', group: 'Analytics', description: 'Access registration and approval analytics', moderatorEligible: true },
  { key: 'reports.export', label: 'Export CSV Reports', group: 'Analytics', description: 'Download platform and audit CSV reports' },
  { key: 'audit_logs.view', label: 'View Audit Logs', group: 'Governance', description: 'Inspect immutable admin & moderation activity logs' },
  { key: 'settings.manage', label: 'Manage Website Settings', group: 'Governance', description: 'Update platform configuration settings' },
  { key: 'admins.manage', label: 'Manage Admins & Roles', group: 'Owner Exclusive', description: 'Create, edit, suspend, or revoke Admin/Moderator accounts', superAdminOnly: true },
  { key: 'security.manage', label: 'Security & 2FA Settings', group: 'Owner Exclusive', description: 'Manage Super Admin 2FA, sessions, and security controls', superAdminOnly: true },
];

export const ALL_PERMISSIONS: AdminPermission[] = PERMISSION_DEFINITIONS.map((p) => p.key);

export const DEFAULT_ADMIN_PERMISSIONS: AdminPermission[] = [
  'users.view',
  'users.edit',
  'users.suspend',
  'factories.view',
  'factories.approve',
  'factories.reject',
  'factories.edit',
  'suppliers.view',
  'suppliers.approve',
  'suppliers.edit',
  'buyers.view',
  'buyers.approve',
  'buyers.edit',
  'documents.review',
  'reports.view',
  'reports.export',
  'content.manage',
  'audit_logs.view',
];

export const DEFAULT_MODERATOR_PERMISSIONS: AdminPermission[] = [
  'factories.view',
  'suppliers.view',
  'buyers.view',
  'documents.review',
];

export function isStaffRole(role?: UserRole | null): boolean {
  return role === 'super_admin' || role === 'admin' || role === 'moderator';
}

export function isSuperAdmin(user?: Pick<UserProfile, 'role' | 'isOwner'> | null): boolean {
  return Boolean(user && user.role === 'super_admin');
}

export function hasPermission(user: UserProfile | null | undefined, permission: AdminPermission): boolean {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  if (!isStaffRole(user.role)) return false;
  if (permission === 'admins.manage' || permission === 'security.manage') return false;
  const list =
    user.permissions && user.permissions.length > 0
      ? user.permissions
      : user.role === 'moderator'
        ? DEFAULT_MODERATOR_PERMISSIONS
        : DEFAULT_ADMIN_PERMISSIONS;
  return list.includes(permission);
}

export function hasAnyPermission(user: UserProfile | null | undefined, permissions: AdminPermission[]): boolean {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  return permissions.some((p) => hasPermission(user, p));
}
