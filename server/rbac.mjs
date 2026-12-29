export const OWNER_EMAIL = 'rokyislam2001@gmail.com';
export const SECONDARY_ADMIN_EMAIL = 'mtiash6@gmail.com';

export const STAFF_ROLES = new Set(['super_admin', 'admin', 'moderator']);

export const ALL_PERMISSIONS = [
  'users.view',
  'users.edit',
  'users.suspend',
  'users.delete',
  'factories.view',
  'factories.approve',
  'factories.reject',
  'factories.edit',
  'factories.delete',
  'suppliers.view',
  'suppliers.approve',
  'suppliers.edit',
  'suppliers.delete',
  'buyers.view',
  'buyers.approve',
  'buyers.edit',
  'documents.review',
  'reports.view',
  'reports.export',
  'content.manage',
  'admins.manage',
  'settings.manage',
  'security.manage',
  'audit_logs.view',
];

export const ALL_PERMISSION_SET = new Set(ALL_PERMISSIONS);

export const SUPER_ADMIN_ONLY_PERMISSIONS = new Set([
  'admins.manage',
  'security.manage',
]);

export const DEFAULT_ADMIN_PERMISSIONS = [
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

export const DEFAULT_MODERATOR_PERMISSIONS = [
  'factories.view',
  'suppliers.view',
  'buyers.view',
  'documents.review',
];

export const MODERATOR_ALLOWED_PERMISSIONS = new Set([
  'factories.view',
  'suppliers.view',
  'buyers.view',
  'users.view',
  'documents.review',
  'reports.view',
]);

export function isStaffRole(role) {
  return STAFF_ROLES.has(role);
}

export function normalizePermissionsForRole(role, requestedPermissions) {
  if (role === 'super_admin') {
    return [...ALL_PERMISSIONS];
  }
  if (!isStaffRole(role)) {
    return [];
  }
  const source = Array.isArray(requestedPermissions)
    ? requestedPermissions
    : role === 'moderator'
      ? DEFAULT_MODERATOR_PERMISSIONS
      : DEFAULT_ADMIN_PERMISSIONS;

  return Array.from(
    new Set(
      source.filter((perm) => {
        if (!ALL_PERMISSION_SET.has(perm)) return false;
        if (SUPER_ADMIN_ONLY_PERMISSIONS.has(perm)) return false;
        if (role === 'moderator' && !MODERATOR_ALLOWED_PERMISSIONS.has(perm)) return false;
        return true;
      })
    )
  );
}

export function getEffectivePermissions(actor) {
  if (!actor) return [];
  if (actor.role === 'super_admin' || (actor.isOwner && actor.role === 'super_admin')) {
    return [...ALL_PERMISSIONS];
  }
  if (!isStaffRole(actor.role)) {
    return [];
  }
  return normalizePermissionsForRole(actor.role, actor.permissions);
}

export function hasPermission(actor, permission) {
  if (!actor) return false;
  if (actor.role === 'super_admin') return true;
  if (!isStaffRole(actor.role)) return false;
  if (SUPER_ADMIN_ONLY_PERMISSIONS.has(permission)) return false;
  const perms = getEffectivePermissions(actor);
  return perms.includes(permission);
}

export function hasAnyPermission(actor, permissions = []) {
  if (!actor) return false;
  if (actor.role === 'super_admin') return true;
  return permissions.some((p) => hasPermission(actor, p));
}
