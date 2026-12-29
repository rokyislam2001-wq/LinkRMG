import crypto from 'node:crypto';
import {
  OWNER_EMAIL,
  ALL_PERMISSIONS,
  STAFF_ROLES,
  isStaffRole,
  hasPermission,
  normalizePermissionsForRole,
} from './rbac.mjs';
import {
  hashPassword,
  generateMfaSecret,
  verifyTotpCode,
  generateBackupCodes,
} from './security.mjs';
import {
  parseJson,
  runInTransaction,
  writeAuditLog,
  mapProfile,
  getSuppliers,
  getFactories,
} from './db.mjs';

export const DEFAULT_SITE_SETTINGS = {
  platformName: 'LinkRMG',
  tagline: "Connecting Bangladesh's RMG Ecosystem",
  maintenanceMode: false,
  allowPublicRegistration: true,
  requireFactoryVerificationForBids: true,
  certExpiryAlertDays: 30,
  sessionTimeoutHours: 24,
  maxLoginAttemptsPerWindow: 25,
  supportEmail: 'support@linkrmg.com',
};

export function getSiteSettings(db) {
  const rows = db.prepare('SELECT * FROM site_settings').all();
  const result = { ...DEFAULT_SITE_SETTINGS };
  let latestAt = '';
  let latestBy = '';
  for (const r of rows) {
    if (r.updated_at && r.updated_at > latestAt) {
      latestAt = r.updated_at;
      latestBy = r.updated_by || '';
    }
    if (r.key in DEFAULT_SITE_SETTINGS) {
      const defVal = DEFAULT_SITE_SETTINGS[r.key];
      if (typeof defVal === 'boolean') result[r.key] = r.value === 'true';
      else if (typeof defVal === 'number') {
        const n = Number(r.value);
        result[r.key] = Number.isFinite(n) ? n : defVal;
      } else {
        result[r.key] = r.value;
      }
    }
  }
  if (latestAt) result.updatedAt = latestAt;
  if (latestBy) result.updatedBy = latestBy;
  return result;
}

export function updateSiteSettings(db, updates, actor, meta = {}) {
  const securityKeys = new Set(['sessionTimeoutHours', 'maxLoginAttemptsPerWindow']);
  const keys = Object.keys(updates || {}).filter((k) => k in DEFAULT_SITE_SETTINGS);
  if (keys.length === 0) {
    return { error: 'No valid settings keys provided.', status: 400 };
  }

  const touchesSecurity = keys.some((k) => securityKeys.has(k));
  const touchesGeneral = keys.some((k) => !securityKeys.has(k));

  if (touchesSecurity && !hasPermission(actor, 'security.manage')) {
    writeAuditLog(db, {
      actorId: actor?.id,
      actorEmail: actor?.email,
      actorName: actor?.fullName,
      actorRole: actor?.role,
      action: 'Unauthorized Security Settings Update Attempt',
      entityType: 'security',
      entityId: 'site_settings',
      actionResult: 'denied',
      details: 'Requires Super Admin security.manage permission.',
      ipAddress: meta.ipAddress,
    });
    return { error: 'Forbidden: Super Admin security permission required.', status: 403 };
  }
  if (touchesGeneral && !hasPermission(actor, 'settings.manage')) {
    writeAuditLog(db, {
      actorId: actor?.id,
      actorEmail: actor?.email,
      actorName: actor?.fullName,
      actorRole: actor?.role,
      action: 'Unauthorized Website Settings Update Attempt',
      entityType: 'settings',
      entityId: 'site_settings',
      actionResult: 'denied',
      details: 'Requires settings.manage permission.',
      ipAddress: meta.ipAddress,
    });
    return { error: 'Forbidden: settings.manage permission required.', status: 403 };
  }

  const previous = getSiteSettings(db);
  const now = new Date().toISOString();

  runInTransaction(db, () => {
    const stmt = db.prepare(`
      INSERT INTO site_settings (key, value, category, updated_by, updated_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at
    `);
    for (const key of keys) {
      let val = updates[key];
      if (key === 'certExpiryAlertDays') val = Math.max(1, Math.min(365, Number(val) || 30));
      if (key === 'sessionTimeoutHours') val = Math.max(1, Math.min(720, Number(val) || 24));
      if (key === 'maxLoginAttemptsPerWindow') val = Math.max(5, Math.min(200, Number(val) || 25));
      const category = securityKeys.has(key) ? 'security' : 'general';
      stmt.run(key, String(val), category, actor.email || actor.fullName, now);
    }
  });

  const updated = getSiteSettings(db);
  const auditLog = writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: touchesSecurity && !touchesGeneral ? 'Updated Security Policy Settings' : 'Updated Website Settings',
    entityType: touchesSecurity && !touchesGeneral ? 'security' : 'settings',
    entityId: 'site_settings',
    previousValue: JSON.stringify(previous),
    updatedValue: JSON.stringify(updated),
    details: `Updated keys: ${keys.join(', ')}`,
    ipAddress: meta.ipAddress,
  });

  return { status: 200, settings: updated, auditLog };
}

export function getAdminOverviewStats(db) {
  const profiles = db.prepare('SELECT id, email, full_name, role, account_status, buyer_verification_status, country, created_at FROM profiles').all();
  const factories = db.prepare('SELECT id, name, contact_email, district, verification_status, created_at FROM factories').all();
  const suppliers = db.prepare('SELECT id, company_name, contact_email, district, verification_status, created_at FROM suppliers').all();
  const rfqCount = db.prepare('SELECT COUNT(*) AS c FROM buyer_requests').get().c;
  const jobCount = db.prepare('SELECT COUNT(*) AS c FROM jobs').get().c;
  const inqCount = db.prepare('SELECT COUNT(*) AS c FROM inquiries').get().c;

  const buyers = profiles.filter((p) => p.role === 'buyer');
  const pendingFac = factories.filter((f) => ['pending', 'submitted', 'under_review'].includes(f.verification_status));
  const pendingSup = suppliers.filter((s) => ['pending', 'under_review'].includes(s.verification_status));
  const pendingBuyers = buyers.filter((b) => ['pending', 'under_review'].includes(b.buyer_verification_status || 'pending'));

  const approvedRegistrations =
    factories.filter((f) => f.verification_status === 'verified').length +
    suppliers.filter((s) => s.verification_status === 'verified').length +
    buyers.filter((b) => (b.buyer_verification_status || 'pending') === 'verified').length;

  const rejectedRegistrations =
    factories.filter((f) => f.verification_status === 'rejected').length +
    suppliers.filter((s) => s.verification_status === 'rejected').length +
    buyers.filter((b) => b.buyer_verification_status === 'rejected').length;

  const suspendedRecords =
    profiles.filter((p) => p.account_status === 'suspended').length +
    factories.filter((f) => f.verification_status === 'suspended').length +
    suppliers.filter((s) => s.verification_status === 'suspended').length;

  const recentRegistrations = [
    ...factories.map((f) => ({
      id: f.id,
      kind: 'factory',
      name: f.name,
      email: f.contact_email,
      location: f.district,
      status: f.verification_status,
      createdAt: f.created_at,
    })),
    ...suppliers.map((s) => ({
      id: s.id,
      kind: 'supplier',
      name: s.company_name,
      email: s.contact_email,
      location: s.district,
      status: s.verification_status,
      createdAt: s.created_at,
    })),
    ...profiles.map((p) => ({
      id: p.id,
      kind: p.role === 'buyer' ? 'buyer' : 'user',
      name: p.full_name,
      email: p.email,
      location: p.country || (p.role === 'buyer' ? 'International' : 'Bangladesh'),
      status: p.role === 'buyer' ? (p.buyer_verification_status || 'pending') : p.account_status,
      createdAt: p.created_at,
    })),
  ]
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .slice(0, 12);

  return {
    totalUsers: profiles.length,
    totalFactories: factories.length,
    totalSuppliers: suppliers.length,
    totalBuyers: buyers.length,
    pendingFactoryApprovals: pendingFac.length,
    pendingSupplierApprovals: pendingSup.length,
    pendingBuyerApprovals: pendingBuyers.length,
    approvedRegistrations,
    rejectedRegistrations,
    suspendedRecords,
    totalRfqs: rfqCount,
    totalJobs: jobCount,
    totalInquiries: inqCount,
    recentRegistrations,
  };
}

export function getAdminReportsData(db) {
  const profiles = db.prepare('SELECT id, role, account_status, buyer_verification_status, created_at FROM profiles').all();
  const factories = db.prepare('SELECT id, district, verification_status, created_at FROM factories').all();
  const suppliers = db.prepare('SELECT id, district, verification_status, created_at FROM suppliers').all();
  const logs = db.prepare('SELECT actor_name, actor_role, action_result, entity_type, created_at FROM audit_logs').all();

  const dailyMap = new Map();
  const monthlyMap = new Map();
  const bump = (map, key, field) => {
    if (!key) return;
    if (!map.has(key)) {
      map.set(key, { period: key, users: 0, factories: 0, suppliers: 0, buyers: 0, total: 0 });
    }
    const row = map.get(key);
    row[field] += 1;
    row.total += 1;
  };

  for (const p of profiles) {
    const day = String(p.created_at || '').slice(0, 10);
    const month = String(p.created_at || '').slice(0, 7);
    bump(dailyMap, day, p.role === 'buyer' ? 'buyers' : 'users');
    bump(monthlyMap, month, p.role === 'buyer' ? 'buyers' : 'users');
  }
  for (const f of factories) {
    const day = String(f.created_at || '').slice(0, 10);
    const month = String(f.created_at || '').slice(0, 7);
    bump(dailyMap, day, 'factories');
    bump(monthlyMap, month, 'factories');
  }
  for (const s of suppliers) {
    const day = String(s.created_at || '').slice(0, 10);
    const month = String(s.created_at || '').slice(0, 7);
    bump(dailyMap, day, 'suppliers');
    bump(monthlyMap, month, 'suppliers');
  }

  const locationMap = new Map();
  for (const f of factories) {
    const d = f.district || 'Unspecified';
    locationMap.set(d, (locationMap.get(d) || 0) + 1);
  }
  const factoriesByLocation = Array.from(locationMap.entries())
    .map(([district, count]) => ({ district, count }))
    .sort((a, b) => b.count - a.count);

  const buyers = profiles.filter((p) => p.role === 'buyer');
  const statusCounts = {
    approved:
      factories.filter((f) => f.verification_status === 'verified').length +
      suppliers.filter((s) => s.verification_status === 'verified').length +
      buyers.filter((b) => (b.buyer_verification_status || 'pending') === 'verified').length,
    pending:
      factories.filter((f) => ['pending', 'submitted', 'under_review', 'draft'].includes(f.verification_status)).length +
      suppliers.filter((s) => ['pending', 'under_review'].includes(s.verification_status)).length +
      buyers.filter((b) => ['pending', 'under_review'].includes(b.buyer_verification_status || 'pending')).length,
    rejected:
      factories.filter((f) => f.verification_status === 'rejected').length +
      suppliers.filter((s) => s.verification_status === 'rejected').length +
      buyers.filter((b) => b.buyer_verification_status === 'rejected').length,
    suspended:
      factories.filter((f) => f.verification_status === 'suspended').length +
      suppliers.filter((s) => s.verification_status === 'suspended').length +
      profiles.filter((p) => p.account_status === 'suspended').length,
  };

  const adminActivityMap = new Map();
  for (const l of logs) {
    const name = l.actor_name || 'Unknown';
    adminActivityMap.set(name, (adminActivityMap.get(name) || 0) + 1);
  }
  const adminActivity = Array.from(adminActivityMap.entries())
    .map(([actorName, actions]) => ({ actorName, actions }))
    .sort((a, b) => b.actions - a.actions);

  return {
    dailyRegistrations: Array.from(dailyMap.values()).sort((a, b) => a.period.localeCompare(b.period)).slice(-14),
    monthlyRegistrations: Array.from(monthlyMap.values()).sort((a, b) => a.period.localeCompare(b.period)),
    factoriesByLocation,
    statusCounts,
    userGrowth: Array.from(monthlyMap.values())
      .sort((a, b) => a.period.localeCompare(b.period))
      .map((m) => ({ period: m.period, users: m.users + m.buyers })),
    adminActivity,
  };
}

// ---------- Admin Management (Super Admin ONLY) ----------

export function listAdminAccounts(db) {
  const rows = db
    .prepare("SELECT * FROM profiles WHERE role IN ('super_admin', 'admin', 'moderator') ORDER BY is_owner DESC, created_at ASC")
    .all();
  const counts = db.prepare('SELECT actor_id, COUNT(*) AS c FROM audit_logs GROUP BY actor_id').all();
  const countMap = new Map(counts.map((c) => [c.actor_id, c.c]));

  return rows.map((r) => ({
    ...mapProfile(r, { includeStaffFields: true }),
    activityCount: countMap.get(r.id) || 0,
  }));
}

export function createStaffAdminAccount(db, payload, actor, meta = {}) {
  if (!actor || actor.role !== 'super_admin') {
    return { error: 'Forbidden: only the Super Admin owner can create Admin or Moderator accounts.', status: 403 };
  }

  const email = (payload.email || '').trim().toLowerCase();
  const fullName = (payload.fullName || '').trim();
  const role = payload.role === 'moderator' ? 'moderator' : payload.role === 'admin' ? 'admin' : null;
  const password = String(payload.password || '');

  if (payload.role === 'super_admin') {
    return { error: 'Forbidden: a second Super Admin account cannot be created.', status: 403 };
  }
  if (!role) {
    return { error: 'Invalid staff role. Must be "admin" or "moderator".', status: 400 };
  }
  if (!email || !fullName) {
    return { error: 'Full name and email address are required.', status: 400 };
  }
  if (password.length < 6) {
    return { error: 'Initial password must be at least 6 characters long.', status: 400 };
  }

  const existing = db.prepare('SELECT * FROM profiles WHERE lower(email) = lower(?)').get(email);
  if (existing && (existing.role === 'super_admin' || existing.is_owner === 1 || email === OWNER_EMAIL)) {
    return { error: 'Cannot overwrite the original Super Admin owner account.', status: 403 };
  }
  if (existing && STAFF_ROLES.has(existing.role)) {
    return { error: 'A staff account with this email already exists.', status: 409 };
  }

  const permissions = normalizePermissionsForRole(role, payload.permissions);
  const now = new Date().toISOString();
  let targetId = existing?.id || `user-${role}-${crypto.randomUUID().slice(0, 8)}`;

  runInTransaction(db, () => {
    if (existing) {
      db.prepare(`
        UPDATE profiles
        SET full_name = ?, role = ?, is_owner = 0, permissions = ?, password_hash = ?,
            account_status = 'active', company_name = ?, updated_at = ?
        WHERE id = ?
      `).run(
        fullName,
        role,
        JSON.stringify(permissions),
        hashPassword(password),
        payload.companyName || 'LinkRMG Governance',
        now,
        existing.id
      );
    } else {
      db.prepare(`
        INSERT INTO profiles (
          id, email, full_name, role, is_owner, permissions, company_name,
          password_hash, account_status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 0, ?, ?, ?, 'active', ?, ?)
      `).run(
        targetId,
        email,
        fullName,
        role,
        JSON.stringify(permissions),
        payload.companyName || 'LinkRMG Governance',
        hashPassword(password),
        now,
        now
      );
    }
  });

  const created = mapProfile(db.prepare('SELECT * FROM profiles WHERE id = ?').get(targetId), {
    includeStaffFields: true,
  });

  const auditLog = writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: `${existing ? 'Promoted' : 'Created'} ${role === 'admin' ? 'Admin' : 'Moderator'}: ${fullName}`,
    entityType: 'admin',
    entityId: targetId,
    previousValue: existing ? JSON.stringify({ role: existing.role }) : null,
    updatedValue: JSON.stringify({ role, permissions }),
    details: `Granted ${permissions.length} permission(s) to ${email}.`,
    ipAddress: meta.ipAddress,
  });

  return { status: 201, admin: { ...created, activityCount: 0 }, auditLog };
}

export function updateStaffAdminAccount(db, targetId, payload, actor, meta = {}) {
  if (!actor || actor.role !== 'super_admin') {
    return { error: 'Forbidden: only the Super Admin owner can modify Admin or Moderator permissions.', status: 403 };
  }

  const existing = db.prepare('SELECT * FROM profiles WHERE id = ?').get(targetId);
  if (!existing) return { error: 'Staff account not found.', status: 404 };

  if (existing.role === 'super_admin' || existing.is_owner === 1 || existing.email.toLowerCase() === OWNER_EMAIL) {
    return { error: 'Protected: the original Super Admin owner account cannot be modified or demoted here.', status: 403 };
  }
  if (payload.role === 'super_admin') {
    return { error: 'Forbidden: Super Admin ownership cannot be assigned to another account.', status: 403 };
  }

  const nextRole = payload.role && (payload.role === 'admin' || payload.role === 'moderator') ? payload.role : existing.role;
  const nextStatus =
    payload.accountStatus === 'active' || payload.accountStatus === 'suspended'
      ? payload.accountStatus
      : existing.account_status;
  const nextPerms =
    payload.permissions !== undefined
      ? normalizePermissionsForRole(nextRole, payload.permissions)
      : nextRole !== existing.role
        ? normalizePermissionsForRole(nextRole)
        : normalizePermissionsForRole(nextRole, parseJson(existing.permissions, []));

  const now = new Date().toISOString();
  const prevPerms = parseJson(existing.permissions, []);

  runInTransaction(db, () => {
    if (payload.newPassword && String(payload.newPassword).length >= 6) {
      db.prepare('UPDATE profiles SET password_hash = ? WHERE id = ?').run(
        hashPassword(String(payload.newPassword)),
        targetId
      );
    }
    db.prepare('UPDATE profiles SET role = ?, permissions = ?, account_status = ?, updated_at = ? WHERE id = ?').run(
      nextRole,
      JSON.stringify(nextPerms),
      nextStatus,
      now,
      targetId
    );
    if (nextStatus === 'suspended') {
      db.prepare('UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(now, targetId);
    }
  });

  const updated = mapProfile(db.prepare('SELECT * FROM profiles WHERE id = ?').get(targetId), {
    includeStaffFields: true,
  });

  const auditLog = writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: `Updated Staff Privileges: ${existing.full_name}`,
    entityType: 'admin',
    entityId: targetId,
    previousValue: JSON.stringify({ role: existing.role, status: existing.account_status, permissions: prevPerms }),
    updatedValue: JSON.stringify({ role: nextRole, status: nextStatus, permissions: nextPerms }),
    details: `${existing.email} (${nextRole}, ${nextStatus}, ${nextPerms.length} perms).`,
    ipAddress: meta.ipAddress,
  });

  return { status: 200, admin: updated, auditLog };
}

export function revokeOrRemoveAdmin(db, targetId, { deleteAccount = false } = {}, actor, meta = {}) {
  if (!actor || actor.role !== 'super_admin') {
    return { error: 'Forbidden: only the Super Admin owner can revoke Admin access.', status: 403 };
  }
  const existing = db.prepare('SELECT * FROM profiles WHERE id = ?').get(targetId);
  if (!existing) return { error: 'Account not found.', status: 404 };

  if (existing.role === 'super_admin' || existing.is_owner === 1 || existing.email.toLowerCase() === OWNER_EMAIL) {
    return { error: 'Protected: the original Super Admin owner account cannot be deleted or revoked.', status: 403 };
  }

  const now = new Date().toISOString();
  runInTransaction(db, () => {
    db.prepare('UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(now, targetId);
    if (deleteAccount) {
      db.prepare('DELETE FROM profiles WHERE id = ?').run(targetId);
    } else {
      db.prepare("UPDATE profiles SET role = 'buyer', permissions = '[]', updated_at = ? WHERE id = ?").run(
        now,
        targetId
      );
    }
  });

  const auditLog = writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: deleteAccount ? `Deleted Admin Account: ${existing.full_name}` : `Revoked Admin Access: ${existing.full_name}`,
    entityType: 'admin',
    entityId: targetId,
    previousValue: JSON.stringify({ role: existing.role, email: existing.email }),
    updatedValue: deleteAccount ? 'DELETED' : JSON.stringify({ role: 'buyer' }),
    details: `${existing.email} ${deleteAccount ? 'permanently removed' : 'demoted to buyer and sessions revoked'}.`,
    ipAddress: meta.ipAddress,
  });

  return { status: 200, auditLog, deleted: deleteAccount };
}

// ---------- User Delete & Edit ----------

export function editUserAccount(db, userId, updates, actor, meta = {}) {
  if (!hasPermission(actor, 'users.edit')) {
    return { error: 'Forbidden: users.edit permission required.', status: 403 };
  }
  const existing = db.prepare('SELECT * FROM profiles WHERE id = ?').get(userId);
  if (!existing) return { error: 'User not found.', status: 404 };

  if ((existing.is_owner === 1 || existing.role === 'super_admin') && actor.id !== existing.id) {
    return { error: 'Forbidden: only the Super Admin owner can edit the owner profile.', status: 403 };
  }
  if (STAFF_ROLES.has(existing.role) && actor.role !== 'super_admin') {
    return { error: 'Forbidden: only Super Admin can edit staff accounts.', status: 403 };
  }

  const now = new Date().toISOString();
  const fullName = updates.fullName !== undefined ? String(updates.fullName).trim() : existing.full_name;
  const companyName = updates.companyName !== undefined ? String(updates.companyName).trim() || null : existing.company_name;
  const phone = updates.phone !== undefined ? String(updates.phone).trim() || null : existing.phone;
  const country = updates.country !== undefined ? String(updates.country).trim() || null : existing.country;
  const internalNotes = updates.internalNotes !== undefined ? String(updates.internalNotes) : existing.internal_notes;

  db.prepare(`
    UPDATE profiles
    SET full_name = ?, company_name = ?, phone = ?, country = ?, internal_notes = ?, updated_at = ?
    WHERE id = ?
  `).run(fullName || existing.full_name, companyName, phone, country, internalNotes, now, userId);

  const updated = mapProfile(db.prepare('SELECT * FROM profiles WHERE id = ?').get(userId), { includeStaffFields: true });
  const auditLog = writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: `Edited User Profile: ${updated.fullName}`,
    entityType: 'user',
    entityId: userId,
    details: `Updated user metadata for ${updated.email}.`,
    ipAddress: meta.ipAddress,
  });

  return { status: 200, profile: updated, auditLog };
}

export function deleteUserAccount(db, userId, actor, meta = {}) {
  if (!hasPermission(actor, 'users.delete')) {
    return { error: 'Forbidden: users.delete permission required.', status: 403 };
  }
  const existing = db.prepare('SELECT * FROM profiles WHERE id = ?').get(userId);
  if (!existing) return { error: 'User not found.', status: 404 };

  if (existing.is_owner === 1 || existing.role === 'super_admin' || existing.email.toLowerCase() === OWNER_EMAIL) {
    return { error: 'Protected: the original Super Admin owner account cannot be deleted.', status: 403 };
  }
  if (actor.id === userId) {
    return { error: 'You cannot delete your own active account.', status: 400 };
  }
  if (STAFF_ROLES.has(existing.role) && actor.role !== 'super_admin') {
    return { error: 'Forbidden: only Super Admin can delete Admin or Moderator accounts.', status: 403 };
  }

  runInTransaction(db, () => {
    db.prepare('DELETE FROM user_sessions WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM notifications WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM saved_factories WHERE buyer_id = ?').run(userId);
    db.prepare("DELETE FROM entity_documents WHERE entity_type = 'buyer' AND entity_id = ?").run(userId);
    db.prepare('DELETE FROM profiles WHERE id = ?').run(userId);
  });

  const auditLog = writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: `Deleted User Account: ${existing.full_name}`,
    entityType: 'user',
    entityId: userId,
    previousValue: JSON.stringify({ email: existing.email, role: existing.role }),
    updatedValue: 'DELETED',
    details: `Safely deleted user ${existing.email} (${existing.role}).`,
    ipAddress: meta.ipAddress,
  });

  return { status: 200, deletedId: userId, auditLog };
}

// ---------- Factory Admin Operations ----------

export function editFactoryAdmin(db, factoryId, updates, actor, meta = {}) {
  if (!hasPermission(actor, 'factories.edit')) {
    return { error: 'Forbidden: factories.edit permission required.', status: 403 };
  }
  const existing = db.prepare('SELECT * FROM factories WHERE id = ?').get(factoryId);
  if (!existing) return { error: 'Factory not found.', status: 404 };

  const now = new Date().toISOString();
  const nextName = updates.name !== undefined ? String(updates.name).trim() || existing.name : existing.name;
  const nextDistrict = updates.district !== undefined ? String(updates.district).trim() || existing.district : existing.district;
  const nextAddress = updates.address !== undefined ? String(updates.address).trim() : existing.address;
  const nextEmail = updates.contactEmail !== undefined ? String(updates.contactEmail).trim() : existing.contact_email;
  const nextPhone = updates.contactPhone !== undefined ? String(updates.contactPhone).trim() : existing.contact_phone;
  const nextWorkers = updates.totalWorkers !== undefined ? Math.max(1, Number(updates.totalWorkers) || existing.total_workers) : existing.total_workers;
  const nextNotes = updates.internalNotes !== undefined ? String(updates.internalNotes) : existing.internal_notes;
  const nextRemarks = updates.adminRemarks !== undefined ? String(updates.adminRemarks) : existing.admin_remarks;

  db.prepare(`
    UPDATE factories
    SET name = ?, district = ?, address = ?, contact_email = ?, contact_phone = ?,
        total_workers = ?, internal_notes = ?, admin_remarks = ?, updated_at = ?
    WHERE id = ?
  `).run(nextName, nextDistrict, nextAddress, nextEmail, nextPhone, nextWorkers, nextNotes, nextRemarks, now, factoryId);

  const auditLog = writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: `Edited Factory Record: ${nextName}`,
    entityType: 'factory',
    entityId: factoryId,
    previousValue: JSON.stringify({ name: existing.name, district: existing.district, totalWorkers: existing.total_workers }),
    updatedValue: JSON.stringify({ name: nextName, district: nextDistrict, totalWorkers: nextWorkers }),
    details: `Admin updated metadata/notes for factory ${nextName}.`,
    ipAddress: meta.ipAddress,
  });

  const factory = getFactories(db, actor).find((f) => f.id === factoryId);
  return { status: 200, factory, auditLog };
}

export function recommendEntityDecision(db, { entityType, entityId, action, note, internalNotes }, actor, meta = {}) {
  if (!hasPermission(actor, 'documents.review')) {
    return { error: 'Forbidden: documents.review permission required.', status: 403 };
  }
  if (action !== 'approve' && action !== 'reject' && action !== null) {
    return { error: 'Invalid recommendation action.', status: 400 };
  }

  const now = new Date().toISOString();
  const actorLabel = `${actor.fullName} (${actor.role})`;

  if (entityType === 'factory') {
    const fac = db.prepare('SELECT id, name, verification_status FROM factories WHERE id = ?').get(entityId);
    if (!fac) return { error: 'Factory not found.', status: 404 };
    const nextStatus = fac.verification_status === 'verified' || fac.verification_status === 'rejected'
      ? fac.verification_status
      : 'under_review';
    db.prepare(`
      UPDATE factories
      SET verification_status = ?, recommended_action = ?, recommendation_note = ?,
          recommended_by = ?, recommended_at = ?, internal_notes = COALESCE(?, internal_notes), updated_at = ?
      WHERE id = ?
    `).run(nextStatus, action, note ?? null, actorLabel, now, internalNotes ?? null, now, entityId);
  } else if (entityType === 'supplier') {
    const sup = db.prepare('SELECT id, company_name, verification_status FROM suppliers WHERE id = ?').get(entityId);
    if (!sup) return { error: 'Supplier not found.', status: 404 };
    const nextStatus = sup.verification_status === 'verified' || sup.verification_status === 'rejected'
      ? sup.verification_status
      : 'under_review';
    db.prepare(`
      UPDATE suppliers
      SET verification_status = ?, recommended_action = ?, recommendation_note = ?,
          recommended_by = ?, recommended_at = ?, internal_notes = COALESCE(?, internal_notes), updated_at = ?
      WHERE id = ?
    `).run(nextStatus, action, note ?? null, actorLabel, now, internalNotes ?? null, now, entityId);
  } else if (entityType === 'buyer') {
    const buyer = db.prepare("SELECT id, full_name, buyer_verification_status FROM profiles WHERE id = ? AND role = 'buyer'").get(entityId);
    if (!buyer) return { error: 'Buyer not found.', status: 404 };
    const nextStatus = buyer.buyer_verification_status === 'verified' || buyer.buyer_verification_status === 'rejected'
      ? buyer.buyer_verification_status
      : 'under_review';
    db.prepare(`
      UPDATE profiles
      SET buyer_verification_status = ?, recommended_action = ?, recommendation_note = ?,
          recommended_by = ?, recommended_at = ?, internal_notes = COALESCE(?, internal_notes), updated_at = ?
      WHERE id = ?
    `).run(nextStatus, action, note ?? null, actorLabel, now, internalNotes ?? null, now, entityId);
  } else {
    return { error: 'Unsupported entityType for recommendation.', status: 400 };
  }

  const auditLog = writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: `Recommended ${action ? action.toUpperCase() : 'REVIEW'} (${entityType})`,
    entityType: 'registration',
    entityId,
    updatedValue: JSON.stringify({ recommendedAction: action, note }),
    details: note || `Marked ${entityType} ${entityId} under review.`,
    ipAddress: meta.ipAddress,
  });

  return { status: 200, auditLog };
}

export function deleteFactoryAdmin(db, factoryId, actor, meta = {}) {
  if (!hasPermission(actor, 'factories.delete')) {
    return { error: 'Forbidden: factories.delete permission required.', status: 403 };
  }
  const existing = db.prepare('SELECT id, name, owner_id FROM factories WHERE id = ?').get(factoryId);
  if (!existing) return { error: 'Factory not found.', status: 404 };

  runInTransaction(db, () => {
    db.prepare('DELETE FROM quotations WHERE factory_id = ?').run(factoryId);
    db.prepare('DELETE FROM factories WHERE id = ?').run(factoryId);
  });

  const auditLog = writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: `Deleted Factory: ${existing.name}`,
    entityType: 'factory',
    entityId: factoryId,
    previousValue: JSON.stringify({ name: existing.name, ownerId: existing.owner_id }),
    updatedValue: 'DELETED',
    details: `Factory record "${existing.name}" permanently removed.`,
    ipAddress: meta.ipAddress,
  });

  return { status: 200, deletedId: factoryId, auditLog };
}

// ---------- Supplier Admin Operations ----------

export function editSupplierAdmin(db, supplierId, updates, actor, meta = {}) {
  if (!hasPermission(actor, 'suppliers.edit')) {
    return { error: 'Forbidden: suppliers.edit permission required.', status: 403 };
  }
  const existing = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(supplierId);
  if (!existing) return { error: 'Supplier not found.', status: 404 };

  const now = new Date().toISOString();
  const nextName = updates.companyName !== undefined ? String(updates.companyName).trim() || existing.company_name : existing.company_name;
  const nextCategory = updates.category !== undefined ? String(updates.category).trim() || existing.category : existing.category;
  const nextDistrict = updates.district !== undefined ? String(updates.district).trim() || existing.district : existing.district;
  const nextEmail = updates.contactEmail !== undefined ? String(updates.contactEmail).trim() : existing.contact_email;
  const nextPhone = updates.contactPhone !== undefined ? String(updates.contactPhone).trim() : existing.contact_phone;
  const nextNotes = updates.internalNotes !== undefined ? String(updates.internalNotes) : existing.internal_notes;

  db.prepare(`
    UPDATE suppliers
    SET company_name = ?, category = ?, district = ?, contact_email = ?, contact_phone = ?, internal_notes = ?, updated_at = ?
    WHERE id = ?
  `).run(nextName, nextCategory, nextDistrict, nextEmail, nextPhone, nextNotes, now, supplierId);

  const auditLog = writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: `Edited Supplier: ${nextName}`,
    entityType: 'supplier',
    entityId: supplierId,
    previousValue: JSON.stringify({ companyName: existing.company_name, category: existing.category }),
    updatedValue: JSON.stringify({ companyName: nextName, category: nextCategory }),
    details: `Updated supplier metadata/notes for ${nextName}.`,
    ipAddress: meta.ipAddress,
  });

  const supplier = getSuppliers(db, actor).find((s) => s.id === supplierId);
  return { status: 200, supplier, auditLog };
}

export function deleteSupplierAdmin(db, supplierId, actor, meta = {}) {
  if (!hasPermission(actor, 'suppliers.delete')) {
    return { error: 'Forbidden: suppliers.delete permission required.', status: 403 };
  }
  const existing = db.prepare('SELECT id, company_name FROM suppliers WHERE id = ?').get(supplierId);
  if (!existing) return { error: 'Supplier not found.', status: 404 };

  runInTransaction(db, () => {
    db.prepare("DELETE FROM entity_documents WHERE entity_type = 'supplier' AND entity_id = ?").run(supplierId);
    db.prepare('DELETE FROM suppliers WHERE id = ?').run(supplierId);
  });

  const auditLog = writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: `Deleted Supplier: ${existing.company_name}`,
    entityType: 'supplier',
    entityId: supplierId,
    previousValue: JSON.stringify({ companyName: existing.company_name }),
    updatedValue: 'DELETED',
    details: `Supplier "${existing.company_name}" removed.`,
    ipAddress: meta.ipAddress,
  });

  return { status: 200, deletedId: supplierId, auditLog };
}

// ---------- Buyer Admin Operations ----------

export function listBuyersAdmin(db) {
  const buyers = db.prepare("SELECT * FROM profiles WHERE role = 'buyer' ORDER BY created_at DESC").all();
  const rfqs = db.prepare('SELECT id, buyer_id, product_type, status, created_at FROM buyer_requests').all();
  const inqs = db.prepare('SELECT id, sender_id, subject, status, created_at FROM inquiries').all();
  const docs = db.prepare("SELECT * FROM entity_documents WHERE entity_type = 'buyer' ORDER BY created_at DESC").all();

  const rfqsByBuyer = new Map();
  for (const r of rfqs) {
    if (!rfqsByBuyer.has(r.buyer_id)) rfqsByBuyer.set(r.buyer_id, []);
    rfqsByBuyer.get(r.buyer_id).push(r);
  }
  const inqsByBuyer = new Map();
  for (const i of inqs) {
    if (!inqsByBuyer.has(i.sender_id)) inqsByBuyer.set(i.sender_id, []);
    inqsByBuyer.get(i.sender_id).push(i);
  }
  const docsByBuyer = new Map();
  for (const d of docs) {
    if (!docsByBuyer.has(d.entity_id)) docsByBuyer.set(d.entity_id, []);
    docsByBuyer.get(d.entity_id).push({
      id: d.id,
      entityType: d.entity_type,
      entityId: d.entity_id,
      documentType: d.document_type,
      title: d.title,
      fileId: d.file_id ?? undefined,
      fileName: d.file_name,
      fileUrl: d.file_url ?? undefined,
      mimeType: d.mime_type,
      sizeBytes: d.size_bytes,
      expiryDate: d.expiry_date ?? undefined,
      verificationStatus: d.verification_status,
      adminRemarks: d.admin_remarks ?? undefined,
      internalNotes: d.internal_notes ?? undefined,
      reviewedBy: d.reviewed_by ?? undefined,
      reviewedAt: d.reviewed_at ?? undefined,
      createdAt: d.created_at,
    });
  }

  return buyers.map((b) => ({
    ...mapProfile(b, { includeStaffFields: true }),
    rfqCount: (rfqsByBuyer.get(b.id) || []).length,
    inquiryCount: (inqsByBuyer.get(b.id) || []).length,
    recentRfqs: (rfqsByBuyer.get(b.id) || []).slice(0, 5),
    documents: docsByBuyer.get(b.id) || [],
  }));
}

export function verifyBuyerAdmin(db, buyerId, { status, accountStatus, remarks, internalNotes }, actor, meta = {}) {
  if (!hasPermission(actor, 'buyers.approve')) {
    return { error: 'Forbidden: buyers.approve permission required.', status: 403 };
  }
  const buyer = db.prepare("SELECT * FROM profiles WHERE id = ? AND role = 'buyer'").get(buyerId);
  if (!buyer) return { error: 'Buyer profile not found.', status: 404 };

  const allowedBuyerStatus = new Set(['pending', 'under_review', 'verified', 'rejected', 'suspended']);
  const nextVerification = status && allowedBuyerStatus.has(status) ? status : (buyer.buyer_verification_status || 'pending');
  const nextAccountStatus =
    accountStatus && (accountStatus === 'active' || accountStatus === 'suspended')
      ? accountStatus
      : nextVerification === 'suspended'
        ? 'suspended'
        : nextVerification === 'verified'
          ? 'active'
          : buyer.account_status;

  const now = new Date().toISOString();
  runInTransaction(db, () => {
    db.prepare(`
      UPDATE profiles
      SET buyer_verification_status = ?, account_status = ?, internal_notes = COALESCE(?, internal_notes),
          recommended_action = NULL, updated_at = ?
      WHERE id = ?
    `).run(nextVerification, nextAccountStatus, internalNotes ?? null, now, buyerId);
  });

  const auditLog = writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: `Buyer Verification: ${nextVerification.toUpperCase()}`,
    entityType: 'buyer',
    entityId: buyerId,
    previousValue: JSON.stringify({ verification: buyer.buyer_verification_status, accountStatus: buyer.account_status }),
    updatedValue: JSON.stringify({ verification: nextVerification, accountStatus: nextAccountStatus }),
    details: `${buyer.full_name} (${buyer.company_name || buyer.email}) — ${remarks || 'Status updated.'}`,
    ipAddress: meta.ipAddress,
  });

  const updatedBuyer = listBuyersAdmin(db).find((b) => b.id === buyerId);
  return { status: 200, buyer: updatedBuyer, auditLog };
}

// ---------- Unified Documents & Certificates ----------

export function listAllVerificationDocuments(db) {
  const facCerts = db
    .prepare(`
      SELECT fc.*, f.name AS entity_name, f.district AS entity_district
      FROM factory_certifications fc
      JOIN factories f ON f.id = fc.factory_id
      ORDER BY fc.created_at DESC
    `)
    .all()
    .map((c) => ({
      id: c.id,
      kind: 'factory_certification',
      entityType: 'factory',
      entityId: c.factory_id,
      entityName: c.entity_name,
      documentType: c.certification_name,
      title: `${c.certification_name} (${c.issuer})`,
      fileId: c.pdf_file_id || c.image_file_id || undefined,
      fileName: c.certificate_number ? `Cert #${c.certificate_number}` : c.certification_name,
      fileUrl: c.pdf_url || c.image_url || c.document_path || undefined,
      expiryDate: c.expiry_date,
      verificationStatus: c.verification_status,
      adminRemarks: c.admin_remarks ?? undefined,
      verifiedBy: c.verified_by ?? undefined,
      verifiedAt: c.verified_at ?? undefined,
      createdAt: c.created_at,
    }));

  const facDocs = db
    .prepare(`
      SELECT fd.*, f.name AS entity_name
      FROM factory_documents fd
      JOIN factories f ON f.id = fd.factory_id
      ORDER BY fd.created_at DESC
    `)
    .all()
    .map((d) => ({
      id: d.id,
      kind: 'factory_document',
      entityType: 'factory',
      entityId: d.factory_id,
      entityName: d.entity_name,
      documentType: d.document_type,
      title: d.title,
      fileId: d.file_id,
      fileName: d.file_name,
      mimeType: d.mime_type,
      sizeBytes: d.size_bytes,
      verificationStatus: d.verification_status,
      adminRemarks: d.admin_remarks ?? undefined,
      verifiedBy: d.verified_by ?? undefined,
      verifiedAt: d.verified_at ?? undefined,
      createdAt: d.created_at,
    }));

  const entityDocs = db
    .prepare(`
      SELECT ed.*,
        COALESCE(
          (SELECT company_name FROM suppliers s WHERE s.id = ed.entity_id AND ed.entity_type = 'supplier'),
          (SELECT full_name FROM profiles p WHERE p.id = ed.entity_id AND ed.entity_type = 'buyer'),
          ed.entity_id
        ) AS entity_name
      FROM entity_documents ed
      ORDER BY ed.created_at DESC
    `)
    .all()
    .map((ed) => ({
      id: ed.id,
      kind: 'entity_document',
      entityType: ed.entity_type,
      entityId: ed.entity_id,
      entityName: ed.entity_name,
      documentType: ed.document_type,
      title: ed.title,
      fileId: ed.file_id ?? undefined,
      fileName: ed.file_name,
      fileUrl: ed.file_url ?? undefined,
      mimeType: ed.mime_type,
      sizeBytes: ed.size_bytes,
      expiryDate: ed.expiry_date ?? undefined,
      verificationStatus: ed.verification_status,
      adminRemarks: ed.admin_remarks ?? undefined,
      internalNotes: ed.internal_notes ?? undefined,
      verifiedBy: ed.reviewed_by ?? undefined,
      verifiedAt: ed.reviewed_at ?? undefined,
      createdAt: ed.created_at,
    }));

  return [...facDocs, ...facCerts, ...entityDocs].sort((a, b) =>
    String(b.createdAt).localeCompare(String(a.createdAt))
  );
}

export function reviewEntityDocument(db, docId, { status, remarks, internalNotes }, actor, meta = {}) {
  if (!hasPermission(actor, 'documents.review')) {
    return { error: 'Forbidden: documents.review permission required.', status: 403 };
  }
  const existing = db.prepare('SELECT * FROM entity_documents WHERE id = ?').get(docId);
  if (!existing) return { error: 'Document not found.', status: 404 };

  const allowed = new Set(['pending', 'under_review', 'needs_correction', 'verified', 'rejected']);
  if (!allowed.has(status)) return { error: 'Invalid status.', status: 400 };

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE entity_documents
    SET verification_status = ?, admin_remarks = ?, internal_notes = COALESCE(?, internal_notes),
        reviewed_by = ?, reviewed_at = ?
    WHERE id = ?
  `).run(status, remarks ?? null, internalNotes ?? null, actor.fullName, now, docId);

  const auditLog = writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: `Document ${status.toUpperCase()}: ${existing.title}`,
    entityType: 'document',
    entityId: docId,
    previousValue: existing.verification_status,
    updatedValue: status,
    details: `${existing.entity_type} (${existing.entity_id}) — ${remarks || 'Reviewed'}`,
    ipAddress: meta.ipAddress,
  });

  return { status: 200, auditLog };
}

export function addEntityDocument(db, payload, actor) {
  if (!actor) return { error: 'Authentication required.', status: 401 };
  const entityType = payload.entityType === 'supplier' ? 'supplier' : 'buyer';
  const entityId = payload.entityId || actor.id;
  if (!isStaffRole(actor.role) && entityId !== actor.id) {
    if (entityType === 'supplier') {
      const sup = db.prepare('SELECT owner_id FROM suppliers WHERE id = ?').get(entityId);
      if (!sup || sup.owner_id !== actor.id) return { error: 'Forbidden.', status: 403 };
    } else {
      return { error: 'Forbidden.', status: 403 };
    }
  }

  const now = new Date().toISOString();
  const id = `edoc-${Date.now()}`;
  db.prepare(`
    INSERT INTO entity_documents (
      id, entity_type, entity_id, document_type, title, file_id, file_name,
      file_url, mime_type, size_bytes, expiry_date, verification_status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
  `).run(
    id,
    entityType,
    entityId,
    payload.documentType || 'Verification Document',
    payload.title || payload.fileName || 'Document',
    payload.fileId ?? null,
    payload.fileName || 'document.pdf',
    payload.fileUrl ?? null,
    payload.mimeType || 'application/pdf',
    Number(payload.sizeBytes) || 0,
    payload.expiryDate ?? null,
    now
  );

  return { status: 201, document: db.prepare('SELECT * FROM entity_documents WHERE id = ?').get(id) };
}

// ---------- Super Admin MFA & Session Management ----------

export function beginMfaSetup(db, actor) {
  if (!actor || actor.role !== 'super_admin') {
    return { error: 'Forbidden: MFA management is restricted to the Super Admin.', status: 403 };
  }
  const { secret, otpauthUri } = generateMfaSecret(actor.email);
  db.prepare('UPDATE profiles SET mfa_secret = ?, mfa_enabled = 0, updated_at = ? WHERE id = ?').run(
    secret,
    new Date().toISOString(),
    actor.id
  );
  return { status: 200, secret, otpauthUri };
}

export function enableMfaSetup(db, actor, code, meta = {}) {
  if (!actor || actor.role !== 'super_admin') {
    return { error: 'Forbidden: MFA management is restricted to the Super Admin.', status: 403 };
  }
  const row = db.prepare('SELECT mfa_secret FROM profiles WHERE id = ?').get(actor.id);
  if (!row?.mfa_secret) {
    return { error: 'Initiate MFA setup first before verifying a code.', status: 400 };
  }
  if (!verifyTotpCode(row.mfa_secret, code)) {
    return { error: 'Invalid 6-digit authenticator code. Ensure your device clock is synced and try again.', status: 400 };
  }

  const { plainCodes, hashedCodes } = generateBackupCodes(8);
  const now = new Date().toISOString();
  db.prepare('UPDATE profiles SET mfa_enabled = 1, mfa_backup_codes = ?, updated_at = ? WHERE id = ?').run(
    JSON.stringify(hashedCodes),
    now,
    actor.id
  );

  const auditLog = writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Enabled Super Admin TOTP 2FA',
    entityType: 'security',
    entityId: actor.id,
    details: 'Two-factor authenticator enabled with 8 recovery codes.',
    ipAddress: meta.ipAddress,
  });

  return { status: 200, enabled: true, backupCodes: plainCodes, auditLog };
}

export function disableMfaSetup(db, actor, code, meta = {}) {
  if (!actor || actor.role !== 'super_admin') {
    return { error: 'Forbidden: MFA management is restricted to the Super Admin.', status: 403 };
  }
  const row = db.prepare('SELECT mfa_secret, mfa_enabled FROM profiles WHERE id = ?').get(actor.id);
  if (!row?.mfa_enabled) {
    return { error: '2FA is already disabled.', status: 400 };
  }
  if (!verifyTotpCode(row.mfa_secret, code)) {
    return { error: 'Enter a valid 6-digit authenticator code to disable 2FA.', status: 401 };
  }
  db.prepare('UPDATE profiles SET mfa_enabled = 0, mfa_secret = NULL, mfa_backup_codes = NULL, updated_at = ? WHERE id = ?').run(
    new Date().toISOString(),
    actor.id
  );

  const auditLog = writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Disabled Super Admin TOTP 2FA',
    entityType: 'security',
    entityId: actor.id,
    details: 'Two-factor authenticator disabled by Super Admin.',
    ipAddress: meta.ipAddress,
  });

  return { status: 200, enabled: false, auditLog };
}

export function listActiveStaffSessions(db, actor) {
  if (!hasPermission(actor, 'security.manage')) {
    return { error: 'Forbidden: security.manage permission required.', status: 403 };
  }
  const rows = db
    .prepare(`
      SELECT s.id, s.user_id, s.ip_address, s.user_agent, s.created_at, s.expires_at,
             p.email, p.full_name, p.role
      FROM user_sessions s
      JOIN profiles p ON p.id = s.user_id
      WHERE s.revoked_at IS NULL
        AND s.expires_at > ?
        AND p.role IN ('super_admin', 'admin', 'moderator')
      ORDER BY s.created_at DESC
    `)
    .all(new Date().toISOString());

  return {
    status: 200,
    sessions: rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      email: r.email,
      fullName: r.full_name,
      role: r.role,
      ipAddress: r.ip_address ?? undefined,
      userAgent: r.user_agent ?? undefined,
      createdAt: r.created_at,
      expiresAt: r.expires_at,
      isCurrent: r.id === actor.sessionId,
    })),
  };
}

export function revokeStaffSession(db, sessionId, actor, meta = {}) {
  if (!hasPermission(actor, 'security.manage')) {
    return { error: 'Forbidden: security.manage permission required.', status: 403 };
  }
  if (sessionId === actor.sessionId) {
    return { error: 'Use Sign Out to end your own current session.', status: 400 };
  }
  const res = db
    .prepare('UPDATE user_sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL')
    .run(new Date().toISOString(), sessionId);
  if (res.changes === 0) return { error: 'Active session not found.', status: 404 };

  const auditLog = writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Revoked Staff Session',
    entityType: 'security',
    entityId: sessionId,
    details: `Terminated staff session ${sessionId}.`,
    ipAddress: meta.ipAddress,
  });

  return { status: 200, auditLog };
}

// ---------- CSV Export ----------

function escapeCsvCell(value) {
  let str = String(value ?? '');
  // Neutralize CSV formula injection
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportAdminCsvReport(db, dataset, actor, meta = {}) {
  if (!hasPermission(actor, 'reports.export')) {
    return { error: 'Forbidden: reports.export permission required.', status: 403 };
  }

  let headers = [];
  let rows = [];

  if (dataset === 'factories') {
    headers = ['ID', 'Name', 'District', 'Email', 'Workers', 'Compliance Score', 'Status', 'Created At'];
    rows = db.prepare('SELECT * FROM factories ORDER BY created_at DESC').all().map((f) => [
      f.id, f.name, f.district, f.contact_email, f.total_workers, f.compliance_score, f.verification_status, f.created_at,
    ]);
  } else if (dataset === 'suppliers') {
    headers = ['ID', 'Company Name', 'Category', 'District', 'Email', 'Status', 'Created At'];
    rows = db.prepare('SELECT * FROM suppliers ORDER BY created_at DESC').all().map((s) => [
      s.id, s.company_name, s.category, s.district, s.contact_email, s.verification_status, s.created_at,
    ]);
  } else if (dataset === 'buyers') {
    headers = ['ID', 'Full Name', 'Email', 'Company', 'Country', 'Account Status', 'Verification Status', 'Created At'];
    rows = db.prepare("SELECT * FROM profiles WHERE role = 'buyer' ORDER BY created_at DESC").all().map((b) => [
      b.id, b.full_name, b.email, b.company_name || '', b.country || '', b.account_status, b.buyer_verification_status, b.created_at,
    ]);
  } else if (dataset === 'users') {
    headers = ['ID', 'Full Name', 'Email', 'Role', 'Account Status', 'Company', 'Last Login', 'Created At'];
    rows = db.prepare('SELECT * FROM profiles ORDER BY created_at DESC').all().map((u) => [
      u.id, u.full_name, u.email, u.role, u.account_status, u.company_name || '', u.last_login_at || '', u.created_at,
    ]);
  } else if (dataset === 'audit_logs') {
    headers = ['ID', 'Actor', 'Email', 'Role', 'Action', 'Entity Type', 'Entity ID', 'Result', 'Previous', 'Updated', 'Details', 'Timestamp'];
    rows = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC').all().map((l) => [
      l.id, l.actor_name, l.actor_email || '', l.actor_role || '', l.action, l.entity_type, l.entity_id,
      l.action_result || 'success', l.previous_value || '', l.updated_value || '', l.details || '', l.created_at,
    ]);
  } else {
    return { error: 'Unknown export dataset.', status: 400 };
  }

  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];

  writeAuditLog(db, {
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: `Exported CSV Report (${dataset})`,
    entityType: 'registration',
    entityId: dataset,
    details: `Exported ${rows.length} row(s).`,
    ipAddress: meta.ipAddress,
  });

  return { status: 200, filename: `linkrmg-${dataset}-${new Date().toISOString().slice(0, 10)}.csv`, csv: csvLines.join('\n') };
}
