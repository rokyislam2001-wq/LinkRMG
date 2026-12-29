import React, { useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Crown,
  Edit3,
  Eye,
  Globe2,
  KeyRound,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserCog,
  XCircle,
} from 'lucide-react';
import {
  AdminPermission,
  UserProfile,
  UserRole,
  VerificationStatus,
} from '../../types';
import {
  DEFAULT_ADMIN_PERMISSIONS,
  DEFAULT_MODERATOR_PERMISSIONS,
  PERMISSION_DEFINITIONS,
  hasPermission,
  isSuperAdmin,
} from '../../lib/rbac';
import { ApiClient } from '../../lib/api';
import { formatDate } from '../../lib/utils';
import { Modal } from '../common/Modal';
import { VerificationBadge } from '../common/Badge';

// ============================================================================
// BUYER MANAGEMENT PANEL
// ============================================================================

export interface BuyerAdminRecord extends UserProfile {
  rfqCount: number;
  inquiryCount: number;
  recentRfqs: Array<{ id: string; product_type: string; status: string; created_at: string }>;
  documents: any[];
}

interface BuyersPanelProps {
  currentUser: UserProfile;
  buyers: BuyerAdminRecord[];
  onRefresh: () => Promise<void>;
  onBanner: (type: 'success' | 'error', text: string) => void;
}

export const BuyersPanel: React.FC<BuyersPanelProps> = ({
  currentUser,
  buyers,
  onRefresh,
  onBanner,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | VerificationStatus>('all');
  const [page, setPage] = useState(1);
  const [selectedBuyer, setSelectedBuyer] = useState<BuyerAdminRecord | null>(null);
  const [notes, setNotes] = useState('');
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState(false);

  const canApprove = hasPermission(currentUser, 'buyers.approve');
  const canEdit = hasPermission(currentUser, 'buyers.edit');
  const pageSize = 8;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return buyers.filter((b) => {
      const vStatus = b.buyerVerificationStatus || 'pending';
      if (statusFilter !== 'all' && vStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        b.fullName.toLowerCase().includes(q) ||
        b.email.toLowerCase().includes(q) ||
        (b.companyName || '').toLowerCase().includes(q) ||
        (b.country || '').toLowerCase().includes(q)
      );
    });
  }, [buyers, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleOpen = (buyer: BuyerAdminRecord) => {
    setSelectedBuyer(buyer);
    setNotes(buyer.internalNotes || '');
    setRemarks('');
  };

  const handleVerifyBuyer = async (
    buyer: BuyerAdminRecord,
    status: VerificationStatus,
    accountStatus?: 'active' | 'suspended'
  ) => {
    setBusy(true);
    try {
      await ApiClient.verifyBuyerAdmin(buyer.id, {
        status,
        accountStatus,
        remarks: remarks.trim() || undefined,
        internalNotes: notes,
      });
      await onRefresh();
      setSelectedBuyer(null);
      onBanner('success', `Buyer "${buyer.fullName}" updated (${status}).`);
    } catch (err: any) {
      onBanner('error', err.message || 'Unable to update buyer.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedBuyer) return;
    setBusy(true);
    try {
      await ApiClient.editUserAdmin(selectedBuyer.id, { internalNotes: notes });
      await onRefresh();
      onBanner('success', `Saved internal notes for ${selectedBuyer.fullName}.`);
      setSelectedBuyer(null);
    } catch (err: any) {
      onBanner('error', err.message || 'Failed to save buyer notes.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Globe2 className="w-5 h-5 text-emerald-700" />
            <span>Buyer Verification &amp; Activity Management</span>
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Verify international importers, inspect sourcing activity, and manage buyer account access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, company, email, country..."
              className="pl-9 pr-3 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rmg-800 w-64"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | VerificationStatus);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold"
          >
            <option value="all">All Verification States</option>
            <option value="pending">Pending</option>
            <option value="under_review">Under Review</option>
            <option value="verified">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="p-3 font-bold text-gray-700">Buyer &amp; Company</th>
              <th className="p-3 font-bold text-gray-700">Country</th>
              <th className="p-3 font-bold text-gray-700">Activity</th>
              <th className="p-3 font-bold text-gray-700">Verification</th>
              <th className="p-3 font-bold text-gray-700">Account</th>
              <th className="p-3 font-bold text-gray-700 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {paged.map((b) => (
              <tr key={b.id} className="hover:bg-gray-50">
                <td className="p-3">
                  <strong className="text-gray-900 font-bold text-sm block">{b.fullName}</strong>
                  <div className="text-gray-600">{b.companyName || 'Independent Buyer'}</div>
                  <div className="text-gray-400 text-[11px]">{b.email}</div>
                </td>
                <td className="p-3 text-gray-700 font-medium">{b.country || 'International'}</td>
                <td className="p-3 text-gray-600">
                  <div>{b.rfqCount} RFQ(s)</div>
                  <div className="text-gray-400">{b.inquiryCount} Inquiry thread(s)</div>
                </td>
                <td className="p-3">
                  <VerificationBadge status={b.buyerVerificationStatus || 'pending'} size="sm" />
                </td>
                <td className="p-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${
                      b.accountStatus === 'suspended'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {b.accountStatus}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleOpen(b)}
                    className="px-3 py-1.5 rounded-lg bg-rmg-900 hover:bg-rmg-800 text-white font-bold inline-flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Inspect</span>
                  </button>
                </td>
              </tr>
            ))}
            {paged.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-gray-500">
                  No buyers match the current search or filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-gray-600 pt-2">
          <span>
            Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filtered.length)} of {filtered.length}
          </span>
          <div className="flex gap-1.5">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-40 font-semibold"
            >
              Prev
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-40 font-semibold"
            >
              Next
            </button>
          </div>
        </div>
      )}

      <Modal
        isOpen={!!selectedBuyer}
        onClose={() => setSelectedBuyer(null)}
        title={selectedBuyer ? `Buyer Profile: ${selectedBuyer.fullName}` : ''}
        description={selectedBuyer ? `${selectedBuyer.companyName || ''} • ${selectedBuyer.email}` : ''}
        maxWidth="2xl"
      >
        {selectedBuyer && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-surface-muted border border-gray-200">
              <div>
                <span className="text-gray-400 block">Country</span>
                <strong>{selectedBuyer.country || 'International'}</strong>
              </div>
              <div>
                <span className="text-gray-400 block">Phone</span>
                <strong>{selectedBuyer.phone || 'Not provided'}</strong>
              </div>
              <div>
                <span className="text-gray-400 block">RFQs / Inquiries</span>
                <strong>
                  {selectedBuyer.rfqCount} / {selectedBuyer.inquiryCount}
                </strong>
              </div>
              <div>
                <span className="text-gray-400 block">Joined</span>
                <strong>{formatDate(selectedBuyer.createdAt)}</strong>
              </div>
            </div>

            {selectedBuyer.recentRfqs.length > 0 && (
              <div>
                <h4 className="font-bold text-gray-800 mb-1.5">Recent Sourcing RFQs</h4>
                <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl px-3">
                  {selectedBuyer.recentRfqs.map((r) => (
                    <div key={r.id} className="py-2 flex items-center justify-between">
                      <span className="font-semibold text-gray-800">{r.product_type}</span>
                      <span className="text-gray-500 uppercase text-[10px] font-bold">{r.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h4 className="font-bold text-gray-800 mb-1.5">
                Verification Documents ({selectedBuyer.documents.length})
              </h4>
              {selectedBuyer.documents.length === 0 ? (
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-500">
                  No buyer verification documents uploaded yet.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {selectedBuyer.documents.map((d) => (
                    <div key={d.id} className="p-2.5 rounded-xl border border-gray-200 flex items-center justify-between">
                      <div>
                        <strong className="text-gray-900">{d.title}</strong>
                        <span className="block text-[11px] text-gray-500">{d.fileName}</span>
                      </div>
                      <VerificationBadge status={d.verificationStatus} size="sm" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Internal Administrative Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={!canEdit && !canApprove}
                className="w-full p-2.5 rounded-xl border border-gray-200"
                placeholder="Private governance notes (never visible to buyer)..."
              />
            </div>

            {canApprove && (
              <div>
                <label className="block font-bold text-gray-700 mb-1">Verification Decision Remarks</label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-gray-200"
                  placeholder="Optional reason logged in audit history..."
                />
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-gray-100">
              {canEdit && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSaveNotes}
                  className="px-3.5 py-2 rounded-xl border border-gray-200 font-bold text-gray-700 hover:bg-gray-50"
                >
                  Save Notes
                </button>
              )}
              {canApprove && (
                <>
                  {selectedBuyer.accountStatus !== 'suspended' ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleVerifyBuyer(selectedBuyer, 'suspended', 'suspended')}
                      className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold"
                    >
                      Suspend Buyer
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleVerifyBuyer(selectedBuyer, 'verified', 'active')}
                      className="px-3.5 py-2 rounded-xl bg-sky-100 text-sky-900 font-bold"
                    >
                      Reactivate Buyer
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleVerifyBuyer(selectedBuyer, 'rejected')}
                    className="px-3.5 py-2 rounded-xl bg-rose-100 text-rose-800 font-bold"
                  >
                    Reject Verification
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleVerifyBuyer(selectedBuyer, 'verified', 'active')}
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
                  >
                    Approve Buyer
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

// ============================================================================
// ADMIN MANAGEMENT PANEL (SUPER ADMIN OWNER EXCLUSIVE)
// ============================================================================

interface AdminManagementPanelProps {
  currentUser: UserProfile;
  staffList: Array<UserProfile & { activityCount: number }>;
  onRefresh: () => Promise<void>;
  onBanner: (type: 'success' | 'error', text: string) => void;
}

export const AdminManagementPanel: React.FC<AdminManagementPanelProps> = ({
  currentUser,
  staffList,
  onRefresh,
  onBanner,
}) => {
  const owner = isSuperAdmin(currentUser);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<UserProfile | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<{ user: UserProfile; deleteAccount: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  // Create form state
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'moderator'>('admin');
  const [newPerms, setNewPerms] = useState<AdminPermission[]>(DEFAULT_ADMIN_PERMISSIONS);

  // Edit form state
  const [editRole, setEditRole] = useState<'admin' | 'moderator'>('admin');
  const [editStatus, setEditStatus] = useState<'active' | 'suspended'>('active');
  const [editPerms, setEditPerms] = useState<AdminPermission[]>([]);
  const [editPassword, setEditPassword] = useState('');

  if (!owner) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-2">
        <Lock className="w-8 h-8 text-rose-600 mx-auto" />
        <h3 className="text-base font-bold text-gray-900">Super Admin Owner Access Only</h3>
        <p className="text-xs text-gray-600">
          Only the original LinkRMG owner can create, edit, or revoke Admin and Moderator accounts.
        </p>
      </div>
    );
  }

  const selectablePermissions = PERMISSION_DEFINITIONS.filter((p) => !p.superAdminOnly);

  const handleTogglePerm = (
    list: AdminPermission[],
    setList: (v: AdminPermission[]) => void,
    perm: AdminPermission
  ) => {
    setList(list.includes(perm) ? list.filter((p) => p !== perm) : [...list, perm]);
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await ApiClient.createStaffAdmin({
        fullName: newName,
        email: newEmail,
        password: newPassword,
        role: newRole,
        permissions: newPerms,
      });
      await onRefresh();
      setCreateOpen(false);
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      onBanner('success', `Created ${newRole.toUpperCase()} account for ${newEmail}.`);
    } catch (err: any) {
      onBanner('error', err.message || 'Failed to create staff account.');
    } finally {
      setBusy(false);
    }
  };

  const openEdit = (staff: UserProfile) => {
    setEditingStaff(staff);
    setEditRole(staff.role === 'moderator' ? 'moderator' : 'admin');
    setEditStatus(staff.accountStatus === 'suspended' ? 'suspended' : 'active');
    setEditPerms(
      staff.permissions && staff.permissions.length > 0
        ? staff.permissions
        : staff.role === 'moderator'
          ? DEFAULT_MODERATOR_PERMISSIONS
          : DEFAULT_ADMIN_PERMISSIONS
    );
    setEditPassword('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    setBusy(true);
    try {
      await ApiClient.updateStaffAdmin(editingStaff.id, {
        role: editRole,
        accountStatus: editStatus,
        permissions: editPerms,
        ...(editPassword.trim().length >= 6 ? { newPassword: editPassword.trim() } : {}),
      });
      await onRefresh();
      setEditingStaff(null);
      onBanner('success', `Updated permissions and access for ${editingStaff.fullName}.`);
    } catch (err: any) {
      onBanner('error', err.message || 'Failed to update admin account.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    setBusy(true);
    try {
      await ApiClient.revokeStaffAdmin(revokeTarget.user.id, revokeTarget.deleteAccount);
      await onRefresh();
      onBanner(
        'success',
        revokeTarget.deleteAccount
          ? `Deleted admin account ${revokeTarget.user.email}.`
          : `Revoked staff privileges for ${revokeTarget.user.email}.`
      );
      setRevokeTarget(null);
    } catch (err: any) {
      onBanner('error', err.message || 'Failed to revoke admin.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <UserCog className="w-5 h-5 text-emerald-700" />
              <span>Admin &amp; Moderator Management</span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Only the Super Admin owner can provision subordinate Admins/Moderators and customize granular permissions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setNewRole('admin');
              setNewPerms(DEFAULT_ADMIN_PERMISSIONS);
              setCreateOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold text-xs inline-flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4 text-lime-accent" />
            <span>Create Admin / Moderator</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="p-3 font-bold text-gray-700">Account &amp; Role</th>
                <th className="p-3 font-bold text-gray-700">Permissions</th>
                <th className="p-3 font-bold text-gray-700">Security &amp; Activity</th>
                <th className="p-3 font-bold text-gray-700">Status</th>
                <th className="p-3 font-bold text-gray-700 text-right">Owner Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {staffList.map((staff) => {
                const isOwnerRow = staff.role === 'super_admin' || staff.isOwner;
                return (
                  <tr key={staff.id} className="hover:bg-gray-50">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <strong className="text-gray-900 font-bold text-sm">{staff.fullName}</strong>
                        {isOwnerRow ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-rmg-900 text-lime-accent">
                            <Crown className="w-3 h-3" /> SUPER ADMIN
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                            {staff.role}
                          </span>
                        )}
                      </div>
                      <div className="text-gray-500 mt-0.5">{staff.email}</div>
                    </td>
                    <td className="p-3">
                      {isOwnerRow ? (
                        <span className="text-emerald-800 font-bold">All Permissions (Immutable Owner)</span>
                      ) : (
                        <div className="flex flex-wrap gap-1 max-w-sm">
                          {(staff.permissions || []).slice(0, 5).map((p) => (
                            <span
                              key={p}
                              className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 text-[10px] font-mono"
                            >
                              {p}
                            </span>
                          ))}
                          {(staff.permissions || []).length > 5 && (
                            <span className="text-[10px] text-gray-500 font-semibold">
                              +{(staff.permissions || []).length - 5} more
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-gray-600">
                      <div>{staff.activityCount} logged action(s)</div>
                      <div className="text-[11px] text-gray-400">
                        Last login: {staff.lastLoginAt ? formatDate(staff.lastLoginAt) : 'Not recorded'}
                      </div>
                      {isOwnerRow && (
                        <div className="text-[10px] font-semibold text-emerald-700">
                          2FA: {staff.mfaEnabled ? 'Enabled' : 'Optional (Security Tab)'}
                        </div>
                      )}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${
                          staff.accountStatus === 'suspended'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {staff.accountStatus}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      {isOwnerRow ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-400">
                          <Lock className="w-3.5 h-3.5" /> Protected Owner
                        </span>
                      ) : (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(staff)}
                            className="px-2.5 py-1.5 rounded-lg bg-rmg-900 hover:bg-rmg-800 text-white font-bold inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit Perms</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRevokeTarget({ user: staff, deleteAccount: false })}
                            className="px-2.5 py-1.5 rounded-lg border border-amber-200 text-amber-800 hover:bg-amber-50 font-bold"
                            title="Revoke Admin Access"
                          >
                            Revoke
                          </button>
                          <button
                            type="button"
                            onClick={() => setRevokeTarget({ user: staff, deleteAccount: true })}
                            className="px-2 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold"
                            title="Delete Account"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Admin / Moderator Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Admin or Moderator Account"
        description="Assign role and exact backend-enforced permissions. Super Admin ownership cannot be delegated."
        maxWidth="4xl"
      >
        <form onSubmit={handleCreateAdmin} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-gray-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Nadia Karim"
                className="w-full px-3 py-2 rounded-xl border border-gray-200"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Work Email *</label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="staff@linkrmg.com"
                className="w-full px-3 py-2 rounded-xl border border-gray-200"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Initial Password * (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Temporary strong password"
                className="w-full px-3 py-2 rounded-xl border border-gray-200"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Staff Role *</label>
              <select
                value={newRole}
                onChange={(e) => {
                  const next = e.target.value as 'admin' | 'moderator';
                  setNewRole(next);
                  setNewPerms(next === 'moderator' ? DEFAULT_MODERATOR_PERMISSIONS : DEFAULT_ADMIN_PERMISSIONS);
                }}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold"
              >
                <option value="admin">Admin (Configurable Operations)</option>
                <option value="moderator">Moderator (Limited Review &amp; Notes)</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-bold text-gray-800 uppercase tracking-wider text-[11px]">
                Select Permissions ({newPerms.length} selected)
              </label>
              <button
                type="button"
                onClick={() =>
                  setNewPerms(
                    newRole === 'moderator'
                      ? DEFAULT_MODERATOR_PERMISSIONS
                      : selectablePermissions.map((p) => p.key)
                  )
                }
                className="text-rmg-800 font-bold hover:underline"
              >
                Select Recommended
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto p-3 rounded-xl border border-gray-200 bg-surface-muted">
              {selectablePermissions.map((perm) => {
                const disabled = newRole === 'moderator' && !perm.moderatorEligible;
                const checked = newPerms.includes(perm.key);
                return (
                  <label
                    key={perm.key}
                    className={`flex items-start gap-2 p-2 rounded-lg border text-[11px] ${
                      disabled
                        ? 'bg-gray-100 border-gray-200 opacity-50 cursor-not-allowed'
                        : checked
                          ? 'bg-emerald-50 border-emerald-300 cursor-pointer'
                          : 'bg-white border-gray-200 cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={checked}
                      onChange={() => handleTogglePerm(newPerms, setNewPerms, perm.key)}
                      className="mt-0.5 rounded text-emerald-700"
                    />
                    <div>
                      <strong className="block text-gray-900">{perm.label}</strong>
                      <span className="text-[10px] text-gray-500 font-mono">{perm.key}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl border border-gray-200 font-semibold text-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold shadow-sm"
            >
              {busy ? 'Creating...' : 'Save & Create Account'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Staff Permissions Modal */}
      <Modal
        isOpen={!!editingStaff}
        onClose={() => setEditingStaff(null)}
        title={editingStaff ? `Edit Staff Access: ${editingStaff.fullName}` : ''}
        description={editingStaff?.email}
        maxWidth="4xl"
      >
        {editingStaff && (
          <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Role</label>
                <select
                  value={editRole}
                  onChange={(e) => {
                    const next = e.target.value as 'admin' | 'moderator';
                    setEditRole(next);
                    if (next === 'moderator') {
                      setEditPerms((prev) =>
                        prev.filter((k) => selectablePermissions.find((d) => d.key === k)?.moderatorEligible)
                      );
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold"
                >
                  <option value="admin">admin</option>
                  <option value="moderator">moderator</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Account Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as 'active' | 'suspended')}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold"
                >
                  <option value="active">active</option>
                  <option value="suspended">suspended</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Reset Password (Optional)</label>
                <input
                  type="password"
                  minLength={6}
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="Leave blank to keep"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto p-3 rounded-xl border border-gray-200 bg-surface-muted">
              {selectablePermissions.map((perm) => {
                const disabled = editRole === 'moderator' && !perm.moderatorEligible;
                const checked = editPerms.includes(perm.key);
                return (
                  <label
                    key={perm.key}
                    className={`flex items-start gap-2 p-2 rounded-lg border text-[11px] ${
                      disabled
                        ? 'bg-gray-100 border-gray-200 opacity-50 cursor-not-allowed'
                        : checked
                          ? 'bg-emerald-50 border-emerald-300 cursor-pointer'
                          : 'bg-white border-gray-200 cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={checked}
                      onChange={() => handleTogglePerm(editPerms, setEditPerms, perm.key)}
                      className="mt-0.5 rounded text-emerald-700"
                    />
                    <div>
                      <strong className="block text-gray-900">{perm.label}</strong>
                      <span className="text-[10px] text-gray-500 font-mono">{perm.key}</span>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setEditingStaff(null)}
                className="px-4 py-2 rounded-xl border border-gray-200 font-semibold text-gray-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2.5 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold"
              >
                {busy ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Confirm Revoke / Delete Modal */}
      <Modal
        isOpen={!!revokeTarget}
        onClose={() => setRevokeTarget(null)}
        title={revokeTarget?.deleteAccount ? 'Confirm Permanent Account Deletion' : 'Confirm Admin Access Revocation'}
        maxWidth="md"
      >
        {revokeTarget && (
          <div className="space-y-4 text-xs">
            <p className="text-gray-700 leading-relaxed">
              {revokeTarget.deleteAccount
                ? `Are you sure you want to permanently delete "${revokeTarget.user.fullName}" (${revokeTarget.user.email})? Active sessions will be terminated immediately.`
                : `Revoke all admin/moderator permissions for "${revokeTarget.user.fullName}" (${revokeTarget.user.email}) and demote them to a regular user account?`}
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setRevokeTarget(null)}
                className="px-4 py-2 rounded-xl border border-gray-200 font-semibold text-gray-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmRevoke}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold"
              >
                {busy ? 'Processing...' : revokeTarget.deleteAccount ? 'Delete Account' : 'Revoke Access'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

// ============================================================================
// ROLES & PERMISSIONS MATRIX PANEL
// ============================================================================

export const RolesPermissionsPanel: React.FC<{ currentUser: UserProfile }> = ({ currentUser }) => {
  const roles: Array<{ role: UserRole; title: string; desc: string }> = [
    { role: 'super_admin', title: 'Super Admin (Owner)', desc: 'Immutable website owner. Full control including Admin management & 2FA.' },
    { role: 'admin', title: 'Admin', desc: 'Created by Super Admin with configurable operational permissions.' },
    { role: 'moderator', title: 'Moderator', desc: 'Reviews docs, marks under review, adds internal notes & recommendations.' },
  ];

  const grouped = useMemo(() => {
    const map = new Map<string, typeof PERMISSION_DEFINITIONS>();
    for (const def of PERMISSION_DEFINITIONS) {
      if (!map.has(def.group)) map.set(def.group, []);
      map.get(def.group)!.push(def);
    }
    return Array.from(map.entries());
  }, []);

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
      <div>
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-emerald-700" />
          <span>RBAC Roles &amp; Granular Permission Matrix</span>
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Every permission is validated server-side before executing database mutations. Your active permissions are highlighted.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {roles.map((r) => (
          <div
            key={r.role}
            className={`p-4 rounded-2xl border ${
              currentUser.role === r.role ? 'border-emerald-400 bg-emerald-50/50' : 'border-gray-200 bg-surface-muted'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm text-gray-900">{r.title}</strong>
              {currentUser.role === r.role && (
                <span className="px-2 py-0.5 rounded-full bg-rmg-900 text-lime-accent text-[10px] font-bold">
                  Your Role
                </span>
              )}
            </div>
            <p className="text-gray-600 mt-1 leading-relaxed">{r.desc}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="p-3 font-bold text-gray-700">Permission</th>
              <th className="p-3 font-bold text-gray-700 text-center">Super Admin</th>
              <th className="p-3 font-bold text-gray-700 text-center">Admin (Default)</th>
              <th className="p-3 font-bold text-gray-700 text-center">Moderator</th>
              <th className="p-3 font-bold text-gray-700 text-center">Your Access</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {grouped.map(([group, defs]) => (
              <React.Fragment key={group}>
                <tr className="bg-surface-muted/70">
                  <td colSpan={5} className="px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-rmg-800">
                    {group}
                  </td>
                </tr>
                {defs.map((d) => {
                  const defaultAdminHas = DEFAULT_ADMIN_PERMISSIONS.includes(d.key);
                  const modHas = DEFAULT_MODERATOR_PERMISSIONS.includes(d.key);
                  const selfHas = hasPermission(currentUser, d.key);
                  return (
                    <tr key={d.key} className="hover:bg-gray-50">
                      <td className="p-3">
                        <div className="font-bold text-gray-900">{d.label}</div>
                        <div className="text-[11px] text-gray-500">
                          <span className="font-mono text-gray-600">{d.key}</span> — {d.description}
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 inline" />
                      </td>
                      <td className="p-3 text-center">
                        {d.superAdminOnly ? (
                          <XCircle className="w-4 h-4 text-gray-300 inline" />
                        ) : defaultAdminHas ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />
                        ) : (
                          <span className="text-[10px] text-amber-700 font-semibold">Configurable</span>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        {modHas ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />
                        ) : d.moderatorEligible ? (
                          <span className="text-[10px] text-amber-700 font-semibold">Optional</span>
                        ) : (
                          <XCircle className="w-4 h-4 text-gray-300 inline" />
                        )}
                      </td>
                      <td className="p-3 text-center">
                        {selfHas ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            Granted
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 text-[10px] font-semibold">
                            Restricted
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
