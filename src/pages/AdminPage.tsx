import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Ban,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Crown,
  Database,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Layers,
  Lock,
  LogIn,
  Menu,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { VerificationBadge, ComplianceScoreBadge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { FactoryReviewModal } from '../components/admin/FactoryReviewModal';
import { SupplierRegistrationReviewModal } from '../components/admin/SupplierRegistrationReviewModal';
import { AdminSectionId, AdminSidebar } from '../components/admin/AdminSidebar';
import {
  AdminManagementPanel,
  BuyerAdminRecord,
  BuyersPanel,
  RolesPermissionsPanel,
} from '../components/admin/AdminGovernancePanels';
import {
  RegistrationRequestsPanel,
  ReportsAnalyticsPanel,
  SecuritySettingsPanel,
  VerificationDeskPanel,
  WebsiteSettingsPanel,
} from '../components/admin/AdminOperationsPanels';
import { SupplierRegistrationService } from '../lib/supplierRegistrationService';
import { SupplierRegistrationData } from '../types/supplierRegistration';
import { getCertificationExpiryInfo } from '../lib/factoryConstants';
import { ApiClient } from '../lib/api';
import { hasPermission, isStaffRole, isSuperAdmin } from '../lib/rbac';
import {
  AccountStatus,
  AdminOverviewStats,
  BuyerRequest,
  Factory,
  Job,
  SiteSettings,
  Supplier,
  UserProfile,
  UserRole,
  VerificationStatus,
} from '../types';
import { formatCurrency, formatDate } from '../lib/utils';

type VerificationTarget =
  | { kind: 'factory'; item: Factory }
  | { kind: 'supplier'; item: Supplier };

const DEFAULT_AUDIT_NOTES: Record<VerificationStatus, string> = {
  verified: 'Reviewed compliance documentation and profile credentials. Approved & verified.',
  needs_correction: 'Please re-upload clearer documentation with valid registration and expiry dates.',
  rejected: 'Does not meet LinkRMG verification criteria at this time.',
  pending: 'Moved back to pending desk review.',
  draft: 'Moved back to factory draft status.',
  submitted: 'Marked as submitted for compliance queue.',
  under_review: 'Assigned to active LinkRMG compliance desk review.',
  suspended: 'Suspended pending compliance or policy review.',
};

const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  super_admin: 'bg-rmg-900 text-lime-accent',
  admin: 'bg-emerald-900 text-emerald-100',
  moderator: 'bg-amber-100 text-amber-900',
  factory: 'bg-emerald-100 text-emerald-800',
  buyer: 'bg-sky-100 text-sky-800',
  supplier: 'bg-amber-100 text-amber-800',
  professional: 'bg-purple-100 text-purple-800',
};

const ACCOUNT_STATUS_STYLES: Record<AccountStatus, string> = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  suspended: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const AdminPage: React.FC = () => {
  const { currentUser, profiles, role, login, verifyMfaLogin, logout, refreshSession, updateUserProfile } = useAuth();
  const {
    factories,
    suppliers,
    buyerRequests,
    jobs,
    applications,
    inquiries,
    auditLogs,
    isDbConnected,
    refreshData,
    updateFactoryVerification,
    verifyCertification,
    verifyFactoryDocument,
    updateSupplierVerification,
    updateRfqStatus,
    updateJobStatus,
    appendAuditLog,
    resetToInitialData,
  } = useData();

  const [activeSection, setActiveSection] = useState<AdminSectionId>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Admin gate sign-in + optional 2FA state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [mfaChallengeToken, setMfaChallengeToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // Live SQLite governance state
  const [overviewStats, setOverviewStats] = useState<AdminOverviewStats | null>(null);
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [buyers, setBuyers] = useState<BuyerAdminRecord[]>([]);
  const [staffList, setStaffList] = useState<Array<UserProfile & { activityCount: number }>>([]);
  const [allDocuments, setAllDocuments] = useState<any[]>([]);
  const [reportsData, setReportsData] = useState<any>(null);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [staffSessions, setStaffSessions] = useState<any[]>([]);

  // Filters, sorting, pagination
  const [factorySearch, setFactorySearch] = useState('');
  const [factoryStatusFilter, setFactoryStatusFilter] = useState<'all' | VerificationStatus>('all');
  const [factorySort, setFactorySort] = useState<'newest' | 'name' | 'score'>('newest');
  const [factoryPage, setFactoryPage] = useState(1);

  const [supplierSearch, setSupplierSearch] = useState('');
  const [supplierStatusFilter, setSupplierStatusFilter] = useState<'all' | VerificationStatus>('all');
  const [supplierPage, setSupplierPage] = useState(1);

  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | UserRole>('all');
  const [userStatusFilter, setUserStatusFilter] = useState<'all' | AccountStatus>('all');
  const [userPage, setUserPage] = useState(1);

  const [marketplaceSection, setMarketplaceSection] = useState<'rfqs' | 'jobs' | 'inquiries'>('rfqs');
  const [auditSearch, setAuditSearch] = useState('');
  const [auditEntityFilter, setAuditEntityFilter] = useState<string>('all');
  const [auditPage, setAuditPage] = useState(1);

  // Modals
  const [verificationTarget, setVerificationTarget] = useState<VerificationTarget | null>(null);
  const [targetStatus, setTargetStatus] = useState<VerificationStatus>('verified');
  const [auditNote, setAuditNote] = useState('');
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [reviewFactoryId, setReviewFactoryId] = useState<string | null>(null);

  const [editFactoryTarget, setEditFactoryTarget] = useState<Factory | null>(null);
  const [editFactoryForm, setEditFactoryForm] = useState({ name: '', district: '', address: '', contactEmail: '', contactPhone: '', totalWorkers: 0, internalNotes: '' });

  const [editSupplierTarget, setEditSupplierTarget] = useState<Supplier | null>(null);
  const [editSupplierForm, setEditSupplierForm] = useState({ companyName: '', category: '', district: '', contactEmail: '', contactPhone: '', internalNotes: '' });

  const [inspectUser, setInspectUser] = useState<UserProfile | null>(null);
  const [editUserNotes, setEditUserNotes] = useState('');

  const [confirmDelete, setConfirmDelete] = useState<{
    kind: 'factory' | 'supplier' | 'user' | 'reset';
    id: string;
    label: string;
  } | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const [supplierRegistrations, setSupplierRegistrations] = useState<SupplierRegistrationData[]>(() =>
    SupplierRegistrationService.listAll()
  );
  const [reviewSupplierRegId, setReviewSupplierRegId] = useState<string | null>(null);

  const reviewSupplierReg = useMemo(
    () => (reviewSupplierRegId ? supplierRegistrations.find((r) => r.id === reviewSupplierRegId) || null : null),
    [reviewSupplierRegId, supplierRegistrations]
  );

  const reviewFactory = useMemo(
    () => (reviewFactoryId ? factories.find((f) => f.id === reviewFactoryId) || null : null),
    [reviewFactoryId, factories]
  );

  const showBanner = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  const isStaffAuthenticated = Boolean(currentUser && isStaffRole(currentUser.role));

  const refreshAdminWorkspace = useCallback(async () => {
    if (!currentUser || !isStaffRole(currentUser.role)) return;
    await refreshData();
    const tasks: Promise<void>[] = [
      ApiClient.getAdminOverview()
        .then((stats) => setOverviewStats(stats))
        .catch(() => {}),
    ];
    if (hasPermission(currentUser, 'users.view')) {
      tasks.push(
        ApiClient.getAdminUsers()
          .then((res) => setAdminUsers(res.users))
          .catch(() => {})
      );
    }
    if (hasPermission(currentUser, 'buyers.view')) {
      tasks.push(
        ApiClient.getAdminBuyers()
          .then((res) => setBuyers(res.buyers))
          .catch(() => {})
      );
    }
    if (hasPermission(currentUser, 'documents.review')) {
      tasks.push(
        ApiClient.getAdminDocuments()
          .then((res) => setAllDocuments(res.documents))
          .catch(() => {})
      );
    }
    if (hasPermission(currentUser, 'reports.view')) {
      tasks.push(
        ApiClient.getAdminReports()
          .then((res) => setReportsData(res))
          .catch(() => {})
      );
    }
    if (hasPermission(currentUser, 'settings.manage')) {
      tasks.push(
        ApiClient.getSiteSettings()
          .then((res) => setSiteSettings(res.settings))
          .catch(() => {})
      );
    }
    if (isSuperAdmin(currentUser)) {
      tasks.push(
        ApiClient.getAdminStaffList()
          .then((res) => setStaffList(res.admins))
          .catch(() => {}),
        ApiClient.getStaffSessions()
          .then((res) => setStaffSessions(res.sessions))
          .catch(() => {})
      );
    }
    await Promise.all(tasks);
  }, [currentUser, refreshData]);

  useEffect(() => {
    if (isStaffAuthenticated) {
      refreshAdminWorkspace();
    }
  }, [isStaffAuthenticated, refreshAdminWorkspace]);

  // Derived metrics (fallback to bootstrap data if SQLite overview is loading)
  const effectiveUsers = adminUsers.length > 0 ? adminUsers : profiles;
  const pendingFactories = useMemo(
    () =>
      factories.filter((f) =>
        ['pending', 'submitted', 'under_review'].includes(f.verificationStatus)
      ),
    [factories]
  );
  const pendingSuppliers = useMemo(
    () => suppliers.filter((s) => ['pending', 'under_review'].includes(s.verificationStatus)),
    [suppliers]
  );
  const pendingBuyersCount = useMemo(
    () =>
      buyers.filter((b) =>
        ['pending', 'under_review'].includes(b.buyerVerificationStatus || 'pending')
      ).length,
    [buyers]
  );

  // Filtered + Sorted + Paginated lists
  const pageSize = 8;

  const filteredFactories = useMemo(() => {
    const q = factorySearch.trim().toLowerCase();
    const list = factories.filter((f) => {
      const matchesStatus = factoryStatusFilter === 'all' || f.verificationStatus === factoryStatusFilter;
      const ownerMatch = effectiveUsers.find((u) => u.id === f.ownerId);
      const matchesQuery =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.district.toLowerCase().includes(q) ||
        f.contactEmail.toLowerCase().includes(q) ||
        (f.industrialArea || '').toLowerCase().includes(q) ||
        (ownerMatch?.fullName || '').toLowerCase().includes(q) ||
        (ownerMatch?.email || '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
    return [...list].sort((a, b) => {
      if (factorySort === 'name') return a.name.localeCompare(b.name);
      if (factorySort === 'score') return b.complianceScore - a.complianceScore;
      return String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt));
    });
  }, [factories, factorySearch, factoryStatusFilter, factorySort, effectiveUsers]);

  const pagedFactories = filteredFactories.slice((factoryPage - 1) * pageSize, factoryPage * pageSize);

  const filteredSuppliers = useMemo(() => {
    const q = supplierSearch.trim().toLowerCase();
    return suppliers.filter((s) => {
      const matchesStatus = supplierStatusFilter === 'all' || s.verificationStatus === supplierStatusFilter;
      const matchesQuery =
        !q ||
        s.companyName.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.contactEmail.toLowerCase().includes(q) ||
        s.district.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [suppliers, supplierSearch, supplierStatusFilter]);

  const pagedSuppliers = filteredSuppliers.slice((supplierPage - 1) * pageSize, supplierPage * pageSize);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return effectiveUsers.filter((u) => {
      const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
      const matchesStatus = userStatusFilter === 'all' || u.accountStatus === userStatusFilter;
      const matchesQuery =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q) ||
        (u.companyName || '').toLowerCase().includes(q);
      return matchesRole && matchesStatus && matchesQuery;
    });
  }, [effectiveUsers, userSearch, userRoleFilter, userStatusFilter]);

  const pagedUsers = filteredUsers.slice((userPage - 1) * pageSize, userPage * pageSize);

  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return auditLogs.filter((log) => {
      const matchesEntity = auditEntityFilter === 'all' || log.entityType === auditEntityFilter;
      const matchesQuery =
        !q ||
        log.action.toLowerCase().includes(q) ||
        log.actorName.toLowerCase().includes(q) ||
        (log.actorEmail || '').toLowerCase().includes(q) ||
        (log.details || '').toLowerCase().includes(q);
      return matchesEntity && matchesQuery;
    });
  }, [auditLogs, auditSearch, auditEntityFilter]);

  const pagedAuditLogs = filteredAuditLogs.slice((auditPage - 1) * 12, auditPage * 12);

  // Handlers
  const openVerificationModal = (target: VerificationTarget, status: VerificationStatus) => {
    setVerificationTarget(target);
    setTargetStatus(status);
    setAuditNote(DEFAULT_AUDIT_NOTES[status]);
  };

  const handleConfirmVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationTarget) return;

    if (verificationTarget.kind === 'factory') {
      updateFactoryVerification(verificationTarget.item.id, targetStatus, auditNote);
      showBanner('success', `Factory "${verificationTarget.item.name}" marked as ${targetStatus}.`);
    } else {
      updateSupplierVerification(verificationTarget.item.id, targetStatus, auditNote);
      showBanner('success', `Supplier "${verificationTarget.item.companyName}" marked as ${targetStatus}.`);
    }

    setVerificationTarget(null);
    setAuditNote('');
    setTimeout(() => {
      refreshAdminWorkspace();
    }, 350);
  };

  const handleUserUpdate = async (
    user: UserProfile,
    updates: { role?: UserRole; accountStatus?: AccountStatus }
  ) => {
    if (user.role === 'super_admin' || user.isOwner) {
      showBanner('error', 'The original Super Admin owner account is protected and cannot be modified here.');
      return;
    }
    if (currentUser?.id === user.id && updates.accountStatus && updates.accountStatus !== 'active') {
      showBanner('error', 'You cannot suspend or deactivate your own active account.');
      return;
    }

    setUpdatingUserId(user.id);
    const res = await updateUserProfile(user.id, updates);
    setUpdatingUserId(null);

    if (!res.ok) {
      showBanner('error', res.error || 'Failed to update user account.');
      return;
    }
    if (res.auditLog) {
      appendAuditLog(res.auditLog);
    }
    await refreshAdminWorkspace();
    showBanner('success', `Updated account settings for ${user.fullName}.`);
  };

  const handleSaveFactoryEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editFactoryTarget) return;
    setActionBusy(true);
    try {
      await ApiClient.editFactoryAdmin(editFactoryTarget.id, editFactoryForm);
      await refreshAdminWorkspace();
      setEditFactoryTarget(null);
      showBanner('success', `Updated factory "${editFactoryForm.name}".`);
    } catch (err: any) {
      showBanner('error', err.message || 'Failed to update factory.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveSupplierEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSupplierTarget) return;
    setActionBusy(true);
    try {
      await ApiClient.editSupplierAdmin(editSupplierTarget.id, editSupplierForm);
      await refreshAdminWorkspace();
      setEditSupplierTarget(null);
      showBanner('success', `Updated supplier "${editSupplierForm.companyName}".`);
    } catch (err: any) {
      showBanner('error', err.message || 'Failed to update supplier.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveUserNotes = async () => {
    if (!inspectUser) return;
    setActionBusy(true);
    try {
      await ApiClient.editUserAdmin(inspectUser.id, { internalNotes: editUserNotes });
      await refreshAdminWorkspace();
      setInspectUser(null);
      showBanner('success', `Saved internal notes for ${inspectUser.fullName}.`);
    } catch (err: any) {
      showBanner('error', err.message || 'Unable to save notes.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmDestructive = async () => {
    if (!confirmDelete) return;
    setActionBusy(true);
    try {
      if (confirmDelete.kind === 'factory') {
        await ApiClient.deleteFactoryAdmin(confirmDelete.id);
        showBanner('success', `Deleted factory "${confirmDelete.label}".`);
      } else if (confirmDelete.kind === 'supplier') {
        await ApiClient.deleteSupplierAdmin(confirmDelete.id);
        showBanner('success', `Deleted supplier "${confirmDelete.label}".`);
      } else if (confirmDelete.kind === 'user') {
        await ApiClient.deleteUserAdmin(confirmDelete.id);
        showBanner('success', `Deleted user account "${confirmDelete.label}".`);
      } else if (confirmDelete.kind === 'reset') {
        resetToInitialData();
        showBanner('success', 'Database refreshed with clean default seed dataset.');
      }
      await refreshAdminWorkspace();
      setConfirmDelete(null);
    } catch (err: any) {
      showBanner('error', err.message || 'Operation failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRfqStatusChange = (rfq: BuyerRequest, status: BuyerRequest['status']) => {
    updateRfqStatus(rfq.id, status);
    showBanner('success', `RFQ "${rfq.productType}" updated to ${status}.`);
  };

  const handleJobStatusChange = (job: Job, status: Job['status']) => {
    updateJobStatus(job.id, status);
    showBanner('success', `Job "${job.title}" updated to ${status}.`);
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    const result = await login(loginEmail, loginPassword);
    setLoginLoading(false);
    if (result.mfaRequired && result.mfaChallengeToken) {
      setMfaChallengeToken(result.mfaChallengeToken);
      return;
    }
    if (!result.ok) {
      setLoginError(result.error || 'Unable to sign in.');
      return;
    }
    if (result.user && !isStaffRole(result.user.role)) {
      setLoginError('Access Denied: this account does not have Super Admin, Admin, or Moderator privileges.');
    }
  };

  const handleAdminMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaChallengeToken) return;
    setLoginError(null);
    setLoginLoading(true);
    const result = await verifyMfaLogin(mfaChallengeToken, mfaCode);
    setLoginLoading(false);
    if (!result.ok) {
      setLoginError(result.error || 'Invalid 2FA verification code.');
      return;
    }
    setMfaChallengeToken(null);
    setMfaCode('');
  };

  // Strict RBAC Role Gate: regular users cannot access Admin Dashboard
  if (!currentUser || !isStaffRole(role)) {
    return (
      <div className="bg-surface-muted min-h-screen py-14 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        <div className="max-w-lg w-full bg-white rounded-3xl border border-gray-200 shadow-sm p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-rmg-900 text-lime-accent flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-rmg-700">
                Protected Governance Portal
              </span>
              <h1 className="text-xl font-extrabold text-gray-900">
                Admin Console Access Required
              </h1>
            </div>
          </div>

          <p className="text-xs text-gray-600 leading-relaxed">
            {currentUser
              ? `Signed in as ${currentUser.fullName} (${role.toUpperCase()}). Regular accounts cannot access governance tools. Sign in with an authorized Super Admin, Admin, or Moderator account.`
              : 'Please sign in with an authorized Super Admin, Admin, or Moderator account to access LinkRMG governance tools.'}
          </p>

          {mfaChallengeToken ? (
            <form onSubmit={handleAdminMfaSubmit} className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-medium">
                Enter your 6-digit TOTP authenticator code or recovery backup code for <strong>{loginEmail}</strong>.
              </div>
              {loginError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {loginError}
                </div>
              )}
              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                  2FA Verification Code
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="123456"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 font-mono text-sm tracking-widest"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMfaChallengeToken(null);
                    setMfaCode('');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 font-semibold text-gray-600"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold"
                >
                  {loginLoading ? 'Verifying...' : 'Verify 2FA & Enter Console'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-3 text-xs">
              {loginError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {loginError}
                </div>
              )}
              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                  Staff Email
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Enter authorized staff email"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rmg-800"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rmg-800"
                />
              </div>
              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>{loginLoading ? 'Verifying...' : 'Sign In to Admin Console'}</span>
              </button>
            </form>
          )}

          <div className="text-center text-xs text-gray-500">
            <Link to="/" className="font-semibold text-rmg-800 hover:underline">
              Return to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const canManageAdmins = isSuperAdmin(currentUser);
  const canApproveFactories = hasPermission(currentUser, 'factories.approve');
  const canRejectFactories = hasPermission(currentUser, 'factories.reject');
  const canEditFactories = hasPermission(currentUser, 'factories.edit');
  const canDeleteFactories = hasPermission(currentUser, 'factories.delete');
  const canApproveSuppliers = hasPermission(currentUser, 'suppliers.approve');
  const canEditSuppliers = hasPermission(currentUser, 'suppliers.edit');
  const canDeleteSuppliers = hasPermission(currentUser, 'suppliers.delete');
  const canEditUsers = hasPermission(currentUser, 'users.edit');
  const canSuspendUsers = hasPermission(currentUser, 'users.suspend');
  const canDeleteUsers = hasPermission(currentUser, 'users.delete');
  const canManageContent = hasPermission(currentUser, 'content.manage');
  const canExportReports = hasPermission(currentUser, 'reports.export');

  const kpis = overviewStats || {
    totalUsers: effectiveUsers.length,
    totalFactories: factories.length,
    totalSuppliers: suppliers.length,
    totalBuyers: buyers.length || effectiveUsers.filter((u) => u.role === 'buyer').length,
    pendingFactoryApprovals: pendingFactories.length,
    pendingSupplierApprovals: pendingSuppliers.length,
    pendingBuyerApprovals: pendingBuyersCount,
    approvedRegistrations:
      factories.filter((f) => f.verificationStatus === 'verified').length +
      suppliers.filter((s) => s.verificationStatus === 'verified').length,
    rejectedRegistrations:
      factories.filter((f) => f.verificationStatus === 'rejected').length +
      suppliers.filter((s) => s.verificationStatus === 'rejected').length,
    suspendedRecords:
      factories.filter((f) => f.verificationStatus === 'suspended').length +
      effectiveUsers.filter((u) => u.accountStatus === 'suspended').length,
    totalRfqs: buyerRequests.length,
    totalJobs: jobs.length,
    totalInquiries: inquiries.length,
    recentRegistrations: [],
  };

  const modalEntityName =
    verificationTarget?.kind === 'factory'
      ? verificationTarget.item.name
      : verificationTarget?.item.companyName;

  return (
    <div className="bg-surface-muted min-h-screen py-6 sm:py-8">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-6">
        <AdminSidebar
          currentUser={currentUser}
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          badges={{
            factories: pendingFactories.length,
            suppliers: pendingSuppliers.length,
            buyers: pendingBuyersCount,
            users: effectiveUsers.length,
            requests: pendingFactories.length + pendingSuppliers.length + pendingBuyersCount,
            verification: allDocuments.filter((d) =>
              ['pending', 'under_review', 'submitted'].includes(d.verificationStatus)
            ).length,
          }}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <div className="flex-1 min-w-0 space-y-6">
          {/* Top Header Bar */}
          <div className="bg-rmg-900 text-white rounded-3xl p-5 sm:p-6 shadow-sm border border-rmg-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-rmg-800 text-white"
                aria-label="Open admin sidebar"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] bg-rmg-800 text-lime-accent font-extrabold px-2.5 py-0.5 rounded-full uppercase">
                    {isSuperAdmin(currentUser)
                      ? 'Super Admin Owner Console'
                      : currentUser.role === 'admin'
                        ? 'Admin Governance Console'
                        : 'Compliance Moderator Desk'}
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                      isDbConnected ? 'bg-emerald-900/70 text-emerald-300' : 'bg-amber-900/70 text-amber-200'
                    }`}
                  >
                    <Database className="w-3 h-3" />
                    {isDbConnected ? 'SQLite Live DB' : 'Offline Cache'}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-white mt-1">
                  LinkRMG Enterprise Governance
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {canManageContent && (
                <button
                  type="button"
                  onClick={() => setActiveSection('audit')}
                  className="px-3.5 py-2 rounded-xl bg-rmg-800 hover:bg-rmg-700 text-rmg-100 font-bold"
                >
                  Audit Logs ({auditLogs.length})
                </button>
              )}
              <button
                type="button"
                onClick={logout}
                className="px-3.5 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-600 text-white font-bold"
              >
                Secure Sign Out
              </button>
            </div>
          </div>

          {banner && (
            <div
              className={`p-4 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
                banner.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                  : 'bg-rose-50 text-rose-900 border-rose-200'
              }`}
            >
              {banner.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{banner.text}</span>
            </div>
          )}

          {/* 1. OVERVIEW DASHBOARD */}
          {activeSection === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                    Total Registered Users
                  </span>
                  <div className="text-2xl font-black text-gray-900 mt-1">{kpis.totalUsers}</div>
                  <span className="text-xs text-gray-500">{kpis.suspendedRecords} suspended record(s)</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                    Total Factories
                  </span>
                  <div className="text-2xl font-black text-gray-900 mt-1">{kpis.totalFactories}</div>
                  <span className="text-xs text-amber-700 font-semibold">
                    {kpis.pendingFactoryApprovals} pending approval
                  </span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                    Total Suppliers
                  </span>
                  <div className="text-2xl font-black text-gray-900 mt-1">{kpis.totalSuppliers}</div>
                  <span className="text-xs text-amber-700 font-semibold">
                    {kpis.pendingSupplierApprovals} pending approval
                  </span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                    Total Buyers
                  </span>
                  <div className="text-2xl font-black text-gray-900 mt-1">{kpis.totalBuyers}</div>
                  <span className="text-xs text-amber-700 font-semibold">
                    {kpis.pendingBuyerApprovals} pending verification
                  </span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                    Approved vs Rejected
                  </span>
                  <div className="text-2xl font-black text-emerald-700 mt-1">{kpis.approvedRegistrations}</div>
                  <span className="text-xs text-rose-600 font-semibold">
                    {kpis.rejectedRegistrations} rejected
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-gray-900">Recent Registration Activity</h2>
                      <p className="text-xs text-gray-500">Latest factories, suppliers, buyers, and users in SQLite.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSection('requests')}
                      className="text-xs font-bold text-rmg-800 hover:underline"
                    >
                      Open Queue →
                    </button>
                  </div>
                  <div className="divide-y divide-gray-100 text-xs">
                    {kpis.recentRegistrations.slice(0, 8).map((rec) => (
                      <div key={`${rec.kind}-${rec.id}`} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 text-[10px] font-bold uppercase">
                              {rec.kind}
                            </span>
                            <strong className="text-gray-900 truncate">{rec.name}</strong>
                          </div>
                          <div className="text-gray-500 text-[11px] truncate">
                            {rec.location || 'Bangladesh'} • {rec.email || 'No email'}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-[11px] font-bold capitalize text-rmg-800 block">{rec.status}</span>
                          <span className="text-[10px] text-gray-400">{formatDate(rec.createdAt)}</span>
                        </div>
                      </div>
                    ))}
                    {kpis.recentRegistrations.length === 0 && (
                      <div className="p-6 text-center text-gray-500">No recent registrations recorded.</div>
                    )}
                  </div>
                </div>

                {/* Marketplace Quick Oversight */}
                <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-gray-900">Marketplace &amp; Audit Snapshot</h2>
                      <p className="text-xs text-gray-500">
                        {kpis.totalRfqs} RFQs • {kpis.totalJobs} Jobs • {kpis.totalInquiries} B2B Inquiries
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 bg-surface-muted p-1 rounded-xl text-xs w-fit">
                    {(['rfqs', 'jobs', 'inquiries'] as const).map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setMarketplaceSection(sec)}
                        className={`px-3 py-1.5 rounded-lg font-bold capitalize ${
                          marketplaceSection === sec ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'
                        }`}
                      >
                        {sec}
                      </button>
                    ))}
                  </div>
                  <div className="divide-y divide-gray-100 text-xs max-h-72 overflow-y-auto">
                    {marketplaceSection === 'rfqs' &&
                      buyerRequests.slice(0, 6).map((rfq) => (
                        <div key={rfq.id} className="py-2.5 flex items-center justify-between gap-2">
                          <div>
                            <strong className="text-gray-900 block">{rfq.productType}</strong>
                            <span className="text-gray-500">
                              {rfq.buyerCompany} • {rfq.quantity.toLocaleString()} {rfq.unit}
                            </span>
                          </div>
                          {canManageContent ? (
                            <select
                              value={rfq.status}
                              onChange={(e) => handleRfqStatusChange(rfq, e.target.value as BuyerRequest['status'])}
                              className="px-2 py-1 rounded-lg border border-gray-200 bg-white font-semibold"
                            >
                              <option value="open">open</option>
                              <option value="under_review">under_review</option>
                              <option value="awarded">awarded</option>
                              <option value="closed">closed</option>
                            </select>
                          ) : (
                            <span className="text-gray-500 uppercase font-bold">{rfq.status}</span>
                          )}
                        </div>
                      ))}
                    {marketplaceSection === 'jobs' &&
                      jobs.slice(0, 6).map((job) => (
                        <div key={job.id} className="py-2.5 flex items-center justify-between gap-2">
                          <div>
                            <strong className="text-gray-900 block">{job.title}</strong>
                            <span className="text-gray-500">
                              {job.companyName} • {applications.filter((a) => a.jobId === job.id).length} applicant(s)
                            </span>
                          </div>
                          {canManageContent ? (
                            <select
                              value={job.status}
                              onChange={(e) => handleJobStatusChange(job, e.target.value as Job['status'])}
                              className="px-2 py-1 rounded-lg border border-gray-200 bg-white font-semibold"
                            >
                              <option value="active">active</option>
                              <option value="closed">closed</option>
                              <option value="draft">draft</option>
                            </select>
                          ) : (
                            <span className="text-gray-500 uppercase font-bold">{job.status}</span>
                          )}
                        </div>
                      ))}
                    {marketplaceSection === 'inquiries' &&
                      inquiries.slice(0, 6).map((inq) => (
                        <div key={inq.id} className="py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <strong className="text-gray-900 block truncate">{inq.subject}</strong>
                            <span className="text-gray-500 truncate block">
                              {inq.senderName} → {inq.factoryName || inq.supplierName || inq.recipientId}
                            </span>
                          </div>
                          <span className="text-[11px] text-gray-500 shrink-0">{formatCurrency(0).replace(/0.*/, '')}{inq.status}</span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. FACTORY MANAGEMENT */}
          {activeSection === 'factories' && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-5">
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-emerald-700" />
                    <span>Factory Management &amp; Verification</span>
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Search, inspect images/certificates/machinery, edit records, approve/reject, suspend, or delete factories.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <div className="relative">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={factorySearch}
                      onChange={(e) => {
                        setFactorySearch(e.target.value);
                        setFactoryPage(1);
                      }}
                      placeholder="Name, email, location, owner..."
                      className="pl-9 pr-3 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rmg-800 w-60"
                    />
                  </div>
                  <select
                    value={factoryStatusFilter}
                    onChange={(e) => {
                      setFactoryStatusFilter(e.target.value as 'all' | VerificationStatus);
                      setFactoryPage(1);
                    }}
                    className="px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="under_review">Under Review</option>
                    <option value="submitted">Submitted</option>
                    <option value="needs_correction">Changes Requested</option>
                    <option value="verified">Approved / Verified</option>
                    <option value="rejected">Rejected</option>
                    <option value="suspended">Suspended</option>
                    <option value="draft">Draft</option>
                  </select>
                  <select
                    value={factorySort}
                    onChange={(e) => setFactorySort(e.target.value as any)}
                    className="px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold"
                  >
                    <option value="newest">Sort: Newest</option>
                    <option value="name">Sort: Name</option>
                    <option value="score">Sort: Audit Score</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="p-3 font-bold text-gray-700">Factory &amp; Location</th>
                      <th className="p-3 font-bold text-gray-700">Compliance</th>
                      <th className="p-3 font-bold text-gray-700">Status</th>
                      <th className="p-3 font-bold text-gray-700 text-right">Governance Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {pagedFactories.map((fac) => (
                      <tr key={fac.id} className="hover:bg-gray-50">
                        <td className="p-3">
                          <div className="flex items-center gap-1.5">
                            <strong className="text-gray-900 font-bold text-sm">{fac.name}</strong>
                            <Link to={`/factories/${fac.slug}`} className="text-rmg-700 hover:text-rmg-900" title="Open profile">
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                          <div className="text-gray-500">
                            {fac.district} • {fac.totalWorkers.toLocaleString()} workers • {fac.contactEmail}
                          </div>
                          {fac.internalNotes && (
                            <div className="text-[11px] text-amber-800 mt-0.5">Note: {fac.internalNotes}</div>
                          )}
                        </td>
                        <td className="p-3">
                          <ComplianceScoreBadge score={fac.complianceScore} />
                          <div className="text-[11px] text-gray-500 mt-1">
                            {fac.certifications.length} cert(s) • {fac.machinery.length} machine lines
                          </div>
                        </td>
                        <td className="p-3">
                          <VerificationBadge status={fac.verificationStatus} size="sm" />
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setReviewFactoryId(fac.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-rmg-900 hover:bg-rmg-800 text-white font-bold"
                            >
                              Inspect
                            </button>
                            {canEditFactories && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditFactoryTarget(fac);
                                  setEditFactoryForm({
                                    name: fac.name,
                                    district: fac.district,
                                    address: fac.address,
                                    contactEmail: fac.contactEmail,
                                    contactPhone: fac.contactPhone,
                                    totalWorkers: fac.totalWorkers,
                                    internalNotes: fac.internalNotes || '',
                                  });
                                }}
                                className="px-2 py-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100 font-bold"
                                title="Edit Factory"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canApproveFactories && fac.verificationStatus !== 'verified' && (
                              <button
                                type="button"
                                onClick={() => openVerificationModal({ kind: 'factory', item: fac }, 'verified')}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
                              >
                                Approve
                              </button>
                            )}
                            {canRejectFactories && fac.verificationStatus !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() => openVerificationModal({ kind: 'factory', item: fac }, 'rejected')}
                                className="px-2 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold"
                                title="Reject"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canRejectFactories && (
                              fac.verificationStatus !== 'suspended' ? (
                                <button
                                  type="button"
                                  onClick={() => openVerificationModal({ kind: 'factory', item: fac }, 'suspended')}
                                  className="px-2 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold"
                                  title="Suspend Factory"
                                >
                                  <PauseCircle className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openVerificationModal({ kind: 'factory', item: fac }, 'verified')}
                                  className="px-2 py-1.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50 font-bold"
                                  title="Reactivate Factory"
                                >
                                  <PlayCircle className="w-3.5 h-3.5" />
                                </button>
                              )
                            )}
                            {canDeleteFactories && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({ kind: 'factory', id: fac.id, label: fac.name })
                                }
                                className="px-2 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold"
                                title="Delete Factory"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {pagedFactories.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-gray-500">
                          No factories match the current filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {filteredFactories.length > pageSize && (
                <div className="flex items-center justify-between text-xs text-gray-500 pt-2">
                  <span>
                    Page {factoryPage} of {Math.ceil(filteredFactories.length / pageSize)}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      disabled={factoryPage <= 1}
                      onClick={() => setFactoryPage((p) => p - 1)}
                      className="px-3 py-1 rounded-lg border border-gray-200 disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      disabled={factoryPage >= Math.ceil(filteredFactories.length / pageSize)}
                      onClick={() => setFactoryPage((p) => p + 1)}
                      className="px-3 py-1 rounded-lg border border-gray-200 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. SUPPLIER MANAGEMENT */}
          {activeSection === 'suppliers' && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <Layers className="w-5 h-5 text-emerald-700" />
                    <span>Supplier &amp; Mill Management</span>
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Review supplier registrations, edit records, approve/reject, suspend, or delete suppliers.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <div className="relative">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={supplierSearch}
                      onChange={(e) => {
                        setSupplierSearch(e.target.value);
                        setSupplierPage(1);
                      }}
                      placeholder="Search supplier, category, email..."
                      className="pl-9 pr-3 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rmg-800"
                    />
                  </div>
                  <select
                    value={supplierStatusFilter}
                    onChange={(e) => {
                      setSupplierStatusFilter(e.target.value as 'all' | VerificationStatus);
                      setSupplierPage(1);
                    }}
                    className="px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="under_review">Under Review</option>
                    <option value="verified">Verified</option>
                    <option value="needs_correction">Needs Correction</option>
                    <option value="rejected">Rejected</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="p-3 font-bold text-gray-700">Supplier Company</th>
                      <th className="p-3 font-bold text-gray-700">Category &amp; Catalog</th>
                      <th className="p-3 font-bold text-gray-700">Contact</th>
                      <th className="p-3 font-bold text-gray-700">Status</th>
                      <th className="p-3 font-bold text-gray-700 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {pagedSuppliers.map((sup) => (
                      <tr key={sup.id} className="hover:bg-gray-50">
                        <td className="p-3">
                          <strong className="text-gray-900 font-bold text-sm block">{sup.companyName}</strong>
                          <span className="text-gray-500">{sup.district}, Bangladesh</span>
                          {sup.internalNotes && (
                            <div className="text-[11px] text-amber-800 mt-0.5">Note: {sup.internalNotes}</div>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-gray-800">{sup.category}</div>
                          <span className="text-gray-500">{sup.products.length} catalog items</span>
                        </td>
                        <td className="p-3 text-gray-600">
                          <div>{sup.contactEmail}</div>
                          <div className="text-gray-400">{sup.contactPhone}</div>
                        </td>
                        <td className="p-3">
                          <VerificationBadge status={sup.verificationStatus} size="sm" />
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {(() => {
                              const matchedReg = supplierRegistrations.find(
                                (r) =>
                                  r.linkedSupplierId === sup.id ||
                                  r.companyInfo.companyName.toLowerCase() === sup.companyName.toLowerCase()
                              );
                              if (!matchedReg) return null;
                              return (
                                <button
                                  type="button"
                                  onClick={() => setReviewSupplierRegId(matchedReg.id)}
                                  className="px-2.5 py-1.5 rounded-lg bg-rmg-900 hover:bg-rmg-800 text-white font-bold"
                                >
                                  Review Certs
                                </button>
                              );
                            })()}
                            {canEditSuppliers && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditSupplierTarget(sup);
                                  setEditSupplierForm({
                                    companyName: sup.companyName,
                                    category: sup.category,
                                    district: sup.district,
                                    contactEmail: sup.contactEmail,
                                    contactPhone: sup.contactPhone,
                                    internalNotes: sup.internalNotes || '',
                                  });
                                }}
                                className="px-2 py-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100 font-bold"
                                title="Edit Supplier"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canApproveSuppliers && sup.verificationStatus !== 'verified' && (
                              <button
                                type="button"
                                onClick={() => openVerificationModal({ kind: 'supplier', item: sup }, 'verified')}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
                              >
                                Approve
                              </button>
                            )}
                            {canApproveSuppliers && sup.verificationStatus !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() => openVerificationModal({ kind: 'supplier', item: sup }, 'rejected')}
                                className="px-2 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold"
                                title="Reject Supplier"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canApproveSuppliers && (
                              sup.verificationStatus !== 'suspended' ? (
                                <button
                                  type="button"
                                  onClick={() => openVerificationModal({ kind: 'supplier', item: sup }, 'suspended')}
                                  className="px-2 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold"
                                  title="Suspend Supplier"
                                >
                                  <PauseCircle className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openVerificationModal({ kind: 'supplier', item: sup }, 'verified')}
                                  className="px-2 py-1.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50 font-bold"
                                  title="Activate Supplier"
                                >
                                  <PlayCircle className="w-3.5 h-3.5" />
                                </button>
                              )
                            )}
                            {canDeleteSuppliers && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({ kind: 'supplier', id: sup.id, label: sup.companyName })
                                }
                                className="px-2 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold"
                                title="Delete Supplier"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {pagedSuppliers.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-gray-500">
                          No suppliers match the current filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. BUYER MANAGEMENT */}
          {activeSection === 'buyers' && (
            <BuyersPanel
              currentUser={currentUser}
              buyers={buyers}
              onRefresh={refreshAdminWorkspace}
              onBanner={showBanner}
            />
          )}

          {/* 5. USER MANAGEMENT */}
          {activeSection === 'users' && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <Users className="w-5 h-5 text-emerald-700" />
                    <span>Centralized User Management</span>
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Inspect account activity, suspend/reactivate users, or safely delete non-owner accounts. Passwords and tokens are never exposed.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <div className="relative">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => {
                        setUserSearch(e.target.value);
                        setUserPage(1);
                      }}
                      placeholder="Search name, email, role..."
                      className="pl-9 pr-3 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rmg-800"
                    />
                  </div>
                  <select
                    value={userRoleFilter}
                    onChange={(e) => {
                      setUserRoleFilter(e.target.value as 'all' | UserRole);
                      setUserPage(1);
                    }}
                    className="px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold"
                  >
                    <option value="all">All Roles</option>
                    <option value="super_admin">Super Admin</option>
                    <option value="admin">Admin</option>
                    <option value="moderator">Moderator</option>
                    <option value="buyer">Buyer</option>
                    <option value="factory">Factory</option>
                    <option value="supplier">Supplier</option>
                    <option value="professional">Professional</option>
                  </select>
                  <select
                    value={userStatusFilter}
                    onChange={(e) => {
                      setUserStatusFilter(e.target.value as 'all' | AccountStatus);
                      setUserPage(1);
                    }}
                    className="px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold"
                  >
                    <option value="all">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="pending">Pending</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="p-3 font-bold text-gray-700">User &amp; Company</th>
                      <th className="p-3 font-bold text-gray-700">Role</th>
                      <th className="p-3 font-bold text-gray-700">Status</th>
                      <th className="p-3 font-bold text-gray-700">Joined / Last Login</th>
                      <th className="p-3 font-bold text-gray-700 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {pagedUsers.map((user) => {
                      const isSelf = user.id === currentUser.id;
                      const isOwnerRow = user.role === 'super_admin' || user.isOwner;
                      const isStaffTarget = isStaffRole(user.role);
                      const isBusy = updatingUserId === user.id;
                      const canMutateTarget = !isOwnerRow && (!isStaffTarget || canManageAdmins);

                      return (
                        <tr key={user.id} className="hover:bg-gray-50">
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <strong className="text-gray-900 font-bold text-sm">{user.fullName}</strong>
                              {isOwnerRow && (
                                <span className="inline-flex items-center gap-1 text-[10px] bg-rmg-900 text-lime-accent font-black px-2 py-0.5 rounded-full">
                                  <Crown className="w-3 h-3" /> Owner
                                </span>
                              )}
                              {isSelf && (
                                <span className="text-[10px] bg-rmg-100 text-rmg-800 font-bold px-2 py-0.5 rounded-full">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="text-gray-500">{user.email}</div>
                            {user.companyName && (
                              <div className="text-gray-400 text-[11px]">{user.companyName}</div>
                            )}
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  ROLE_BADGE_STYLES[user.role]
                                }`}
                              >
                                {user.role.replace('_', ' ')}
                              </span>
                              {canManageAdmins && !isOwnerRow && (
                                <select
                                  disabled={isSelf || isBusy}
                                  value={user.role}
                                  onChange={(e) => handleUserUpdate(user, { role: e.target.value as UserRole })}
                                  className="px-2 py-1 rounded-lg border border-gray-200 bg-white text-xs disabled:opacity-50"
                                  aria-label={`Change role for ${user.fullName}`}
                                >
                                  <option value="buyer">buyer</option>
                                  <option value="factory">factory</option>
                                  <option value="supplier">supplier</option>
                                  <option value="professional">professional</option>
                                  <option value="moderator">moderator</option>
                                  <option value="admin">admin</option>
                                </select>
                              )}
                            </div>
                          </td>
                          <td className="p-3">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold capitalize ${
                                ACCOUNT_STATUS_STYLES[user.accountStatus]
                              }`}
                            >
                              {user.accountStatus}
                            </span>
                          </td>
                          <td className="p-3 text-gray-500">
                            <div>{formatDate(user.createdAt)}</div>
                            {user.lastLoginAt && (
                              <div className="text-[10px] text-gray-400">Login: {formatDate(user.lastLoginAt)}</div>
                            )}
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setInspectUser(user);
                                  setEditUserNotes(user.internalNotes || '');
                                }}
                                className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100 font-bold inline-flex items-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" /> Details
                              </button>
                              {canSuspendUsers && canMutateTarget && user.accountStatus !== 'active' && (
                                <button
                                  disabled={isBusy}
                                  onClick={() => handleUserUpdate(user, { accountStatus: 'active' })}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1 disabled:opacity-50"
                                >
                                  <UserCheck className="w-3.5 h-3.5" /> Activate
                                </button>
                              )}
                              {canSuspendUsers && canMutateTarget && user.accountStatus !== 'suspended' && (
                                <button
                                  disabled={isSelf || isBusy}
                                  onClick={() => handleUserUpdate(user, { accountStatus: 'suspended' })}
                                  className="px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold inline-flex items-center gap-1 disabled:opacity-40"
                                >
                                  <Ban className="w-3.5 h-3.5" /> Suspend
                                </button>
                              )}
                              {canDeleteUsers && canMutateTarget && !isSelf && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDelete({ kind: 'user', id: user.id, label: user.email })
                                  }
                                  className="px-2 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold"
                                  title="Delete user account"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {pagedUsers.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-gray-500">
                          No users match the current filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {filteredUsers.length > pageSize && (
                <div className="flex items-center justify-between text-xs text-gray-500 pt-2">
                  <span>
                    Page {userPage} of {Math.ceil(filteredUsers.length / pageSize)}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      disabled={userPage <= 1}
                      onClick={() => setUserPage((p) => p - 1)}
                      className="px-3 py-1 rounded-lg border border-gray-200 disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      disabled={userPage >= Math.ceil(filteredUsers.length / pageSize)}
                      onClick={() => setUserPage((p) => p + 1)}
                      className="px-3 py-1 rounded-lg border border-gray-200 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 6. REGISTRATION REQUESTS */}
          {activeSection === 'requests' && (
            <RegistrationRequestsPanel
              currentUser={currentUser}
              factories={factories}
              suppliers={suppliers}
              buyers={buyers}
              onApproveFactory={(fac) => openVerificationModal({ kind: 'factory', item: fac }, 'verified')}
              onRejectFactory={(fac) => openVerificationModal({ kind: 'factory', item: fac }, 'rejected')}
              onReviewFactoryDocs={(facId) => setReviewFactoryId(facId)}
              onApproveSupplier={(sup) => openVerificationModal({ kind: 'supplier', item: sup }, 'verified')}
              onRejectSupplier={(sup) => openVerificationModal({ kind: 'supplier', item: sup }, 'rejected')}
              onRefresh={refreshAdminWorkspace}
              onBanner={showBanner}
            />
          )}

          {/* 7. VERIFICATION & CERTIFICATES */}
          {activeSection === 'verification' && (
            <VerificationDeskPanel
              currentUser={currentUser}
              documents={allDocuments}
              onRefresh={refreshAdminWorkspace}
              onBanner={showBanner}
            />
          )}

          {/* 8. ADMIN MANAGEMENT (SUPER ADMIN ONLY) */}
          {activeSection === 'admins' && (
            <AdminManagementPanel
              currentUser={currentUser}
              staffList={staffList}
              onRefresh={refreshAdminWorkspace}
              onBanner={showBanner}
            />
          )}

          {/* 9. ROLES & PERMISSIONS */}
          {activeSection === 'permissions' && <RolesPermissionsPanel currentUser={currentUser} />}

          {/* 10. REPORTS & ANALYTICS */}
          {activeSection === 'reports' && (
            <ReportsAnalyticsPanel
              currentUser={currentUser}
              reports={reportsData}
              onBanner={showBanner}
            />
          )}

          {/* 11. ACTIVITY LOGS */}
          {activeSection === 'audit' && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Immutable Admin &amp; Governance Activity Log</h2>
                  <p className="text-xs text-gray-500">
                    Protected append-only audit trail recording admin ID, actor email, previous/updated values, and outcome.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <div className="relative">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={auditSearch}
                      onChange={(e) => {
                        setAuditSearch(e.target.value);
                        setAuditPage(1);
                      }}
                      placeholder="Search actor, action, details..."
                      className="pl-9 pr-3 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rmg-800"
                    />
                  </div>
                  <select
                    value={auditEntityFilter}
                    onChange={(e) => {
                      setAuditEntityFilter(e.target.value);
                      setAuditPage(1);
                    }}
                    className="px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold"
                  >
                    <option value="all">All Entities</option>
                    <option value="factory">Factory</option>
                    <option value="supplier">Supplier</option>
                    <option value="buyer">Buyer</option>
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                    <option value="certification">Certification</option>
                    <option value="document">Document</option>
                    <option value="settings">Settings</option>
                    <option value="security">Security</option>
                    <option value="registration">Registration</option>
                  </select>
                  {canExportReports && (
                    <button
                      type="button"
                      onClick={() => ApiClient.downloadAdminCsv('audit_logs')}
                      className="px-3 py-2 rounded-xl bg-rmg-900 text-white font-bold inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5 text-lime-accent" /> Export CSV
                    </button>
                  )}
                </div>
              </div>

              <div className="divide-y divide-gray-100 text-xs">
                {pagedAuditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-gray-900">{log.action}</span>
                        <span className="text-[10px] bg-gray-100 text-gray-700 px-2 py-0.5 rounded uppercase font-semibold">
                          {log.entityType}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                            log.actionResult === 'denied' || log.actionResult === 'failed'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          {log.actionResult || 'success'}
                        </span>
                      </div>
                      <p className="text-gray-600">{log.details}</p>
                      {(log.previousValue || log.updatedValue) && (
                        <div className="text-[11px] text-gray-500 font-mono truncate max-w-2xl">
                          {log.previousValue ? `Prev: ${log.previousValue}` : ''}{' '}
                          {log.updatedValue ? `→ Next: ${log.updatedValue}` : ''}
                        </div>
                      )}
                    </div>

                    <div className="text-right shrink-0 text-gray-400 text-[11px]">
                      <div className="font-semibold text-gray-700">
                        {log.actorName} {log.actorRole ? `(${log.actorRole})` : ''}
                      </div>
                      <div>{log.actorEmail || log.actorId}</div>
                      <div>{formatDate(log.createdAt)}</div>
                    </div>
                  </div>
                ))}
                {pagedAuditLogs.length === 0 && (
                  <div className="p-8 text-center text-gray-500">No matching audit logs found.</div>
                )}
              </div>

              {filteredAuditLogs.length > 12 && (
                <div className="flex items-center justify-between text-xs text-gray-500 pt-2">
                  <span>
                    Page {auditPage} of {Math.ceil(filteredAuditLogs.length / 12)}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      disabled={auditPage <= 1}
                      onClick={() => setAuditPage((p) => p - 1)}
                      className="px-3 py-1 rounded-lg border border-gray-200 disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      disabled={auditPage >= Math.ceil(filteredAuditLogs.length / 12)}
                      onClick={() => setAuditPage((p) => p + 1)}
                      className="px-3 py-1 rounded-lg border border-gray-200 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 12. WEBSITE SETTINGS */}
          {activeSection === 'settings' && (
            <WebsiteSettingsPanel
              currentUser={currentUser}
              settings={siteSettings}
              onSave={async (updates) => {
                try {
                  const res = await ApiClient.updateSiteSettings(updates);
                  setSiteSettings(res.settings);
                  await refreshAdminWorkspace();
                  showBanner('success', 'Website settings updated and logged.');
                } catch (err: any) {
                  showBanner('error', err.message || 'Could not update website settings.');
                }
              }}
              onResetSeed={() =>
                setConfirmDelete({ kind: 'reset', id: 'seed', label: 'Default LinkRMG Dataset' })
              }
            />
          )}

          {/* 13. SECURITY SETTINGS */}
          {activeSection === 'security' && (
            <SecuritySettingsPanel
              currentUser={currentUser}
              settings={siteSettings}
              sessions={staffSessions}
              onRefresh={refreshAdminWorkspace}
              onRefreshSession={refreshSession}
              onBanner={showBanner}
            />
          )}
        </div>
      </div>

      {/* Detailed Factory Review Modal */}
      <FactoryReviewModal
        factory={reviewFactory}
        onClose={() => setReviewFactoryId(null)}
        onVerifyFactory={(factoryId, status, remarks) => {
          updateFactoryVerification(factoryId, status, remarks);
          showBanner('success', `Factory status updated to ${status.replace('_', ' ')}.`);
          setTimeout(() => refreshAdminWorkspace(), 350);
        }}
        onVerifyCertification={async (factoryId, certId, status, remarks) => {
          await verifyCertification(factoryId, certId, status, remarks);
          await refreshAdminWorkspace();
          showBanner('success', `Certification marked as ${status.replace('_', ' ')}.`);
        }}
        onVerifyDocument={async (factoryId, docId, status, remarks) => {
          await verifyFactoryDocument(factoryId, docId, status, remarks);
          await refreshAdminWorkspace();
          showBanner('success', `Document marked as ${status.replace('_', ' ')}.`);
        }}
      />

      {/* Verification Action Modal */}
      <Modal
        isOpen={!!verificationTarget}
        onClose={() => setVerificationTarget(null)}
        title={`Set Status: ${targetStatus.toUpperCase()} for ${modalEntityName || ''}`}
        description="Recorded in the permanent audit log. An automated notification will be sent to the profile owner."
        maxWidth="md"
      >
        <form onSubmit={handleConfirmVerification} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
              Audit Notes &amp; Reason for Decision
            </label>
            <textarea
              required
              rows={4}
              value={auditNote}
              onChange={(e) => setAuditNote(e.target.value)}
              className="w-full p-3 rounded-xl border border-gray-200 text-xs leading-relaxed"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setVerificationTarget(null)}
              className="px-4 py-2 rounded-xl font-semibold text-gray-600 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl font-bold bg-rmg-900 text-white hover:bg-rmg-800 text-xs shadow-sm"
            >
              Confirm Status Update
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Factory Modal */}
      <Modal
        isOpen={!!editFactoryTarget}
        onClose={() => setEditFactoryTarget(null)}
        title={editFactoryTarget ? `Edit Factory: ${editFactoryTarget.name}` : ''}
        maxWidth="lg"
      >
        <form onSubmit={handleSaveFactoryEdit} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-gray-700 mb-1">Factory Name</label>
              <input
                type="text"
                required
                value={editFactoryForm.name}
                onChange={(e) => setEditFactoryForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-gray-200"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">District</label>
              <input
                type="text"
                required
                value={editFactoryForm.district}
                onChange={(e) => setEditFactoryForm((f) => ({ ...f, district: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-gray-200"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Contact Email</label>
              <input
                type="email"
                value={editFactoryForm.contactEmail}
                onChange={(e) => setEditFactoryForm((f) => ({ ...f, contactEmail: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-gray-200"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Total Workers</label>
              <input
                type="number"
                min={1}
                value={editFactoryForm.totalWorkers}
                onChange={(e) => setEditFactoryForm((f) => ({ ...f, totalWorkers: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl border border-gray-200"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-gray-700 mb-1">Address</label>
              <input
                type="text"
                value={editFactoryForm.address}
                onChange={(e) => setEditFactoryForm((f) => ({ ...f, address: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-gray-200"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-gray-700 mb-1">Internal Administrative Notes</label>
              <textarea
                rows={3}
                value={editFactoryForm.internalNotes}
                onChange={(e) => setEditFactoryForm((f) => ({ ...f, internalNotes: e.target.value }))}
                className="w-full p-2.5 rounded-xl border border-gray-200"
                placeholder="Private admin/moderator notes..."
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <button type="button" onClick={() => setEditFactoryTarget(null)} className="px-4 py-2 rounded-xl border border-gray-200 font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={actionBusy} className="px-4 py-2 rounded-xl bg-rmg-900 text-white font-bold">
              {actionBusy ? 'Saving...' : 'Save Factory Record'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Supplier Modal */}
      <Modal
        isOpen={!!editSupplierTarget}
        onClose={() => setEditSupplierTarget(null)}
        title={editSupplierTarget ? `Edit Supplier: ${editSupplierTarget.companyName}` : ''}
        maxWidth="lg"
      >
        <form onSubmit={handleSaveSupplierEdit} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-gray-700 mb-1">Company Name</label>
              <input
                type="text"
                required
                value={editSupplierForm.companyName}
                onChange={(e) => setEditSupplierForm((f) => ({ ...f, companyName: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-gray-200"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">District</label>
              <input
                type="text"
                value={editSupplierForm.district}
                onChange={(e) => setEditSupplierForm((f) => ({ ...f, district: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-gray-200"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Contact Email</label>
              <input
                type="email"
                value={editSupplierForm.contactEmail}
                onChange={(e) => setEditSupplierForm((f) => ({ ...f, contactEmail: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-gray-200"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Contact Phone</label>
              <input
                type="text"
                value={editSupplierForm.contactPhone}
                onChange={(e) => setEditSupplierForm((f) => ({ ...f, contactPhone: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-gray-200"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-gray-700 mb-1">Internal Administrative Notes</label>
              <textarea
                rows={3}
                value={editSupplierForm.internalNotes}
                onChange={(e) => setEditSupplierForm((f) => ({ ...f, internalNotes: e.target.value }))}
                className="w-full p-2.5 rounded-xl border border-gray-200"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <button type="button" onClick={() => setEditSupplierTarget(null)} className="px-4 py-2 rounded-xl border border-gray-200 font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={actionBusy} className="px-4 py-2 rounded-xl bg-rmg-900 text-white font-bold">
              {actionBusy ? 'Saving...' : 'Save Supplier Record'}
            </button>
          </div>
        </form>
      </Modal>

      {/* User Account Details Modal */}
      <Modal
        isOpen={!!inspectUser}
        onClose={() => setInspectUser(null)}
        title={inspectUser ? `Account Details: ${inspectUser.fullName}` : ''}
        description={inspectUser?.email}
        maxWidth="lg"
      >
        {inspectUser && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-surface-muted border border-gray-200">
              <div><span className="text-gray-400 block">Role</span><strong className="uppercase">{inspectUser.role}</strong></div>
              <div><span className="text-gray-400 block">Status</span><strong className="capitalize">{inspectUser.accountStatus}</strong></div>
              <div><span className="text-gray-400 block">Company</span><strong>{inspectUser.companyName || '—'}</strong></div>
              <div><span className="text-gray-400 block">Registered</span><strong>{formatDate(inspectUser.createdAt)}</strong></div>
              <div><span className="text-gray-400 block">Last Login</span><strong>{inspectUser.lastLoginAt ? formatDate(inspectUser.lastLoginAt) : 'Not recorded'}</strong></div>
              <div><span className="text-gray-400 block">Country</span><strong>{inspectUser.country || 'Bangladesh'}</strong></div>
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Internal Staff Notes</label>
              <textarea
                rows={3}
                disabled={!canEditUsers || (inspectUser.isOwner && currentUser.id !== inspectUser.id)}
                value={editUserNotes}
                onChange={(e) => setEditUserNotes(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-gray-200"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button type="button" onClick={() => setInspectUser(null)} className="px-4 py-2 rounded-xl border border-gray-200 font-semibold">
                Close
              </button>
              {canEditUsers && !(inspectUser.isOwner && currentUser.id !== inspectUser.id) && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={handleSaveUserNotes}
                  className="px-4 py-2 rounded-xl bg-rmg-900 text-white font-bold"
                >
                  Save Notes
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Destructive Action Confirmation Dialog */}
      <Modal
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Confirm Destructive Action"
        maxWidth="md"
      >
        {confirmDelete && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900">
              {confirmDelete.kind === 'reset'
                ? 'Resetting the database restores default sample factories, suppliers, RFQs, and audit logs while preserving configured Super Admin/Admin credentials.'
                : `Are you sure you want to permanently delete ${confirmDelete.kind} "${confirmDelete.label}"? This action is recorded in the audit log and cannot be undone.`}
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-xl border border-gray-200 font-semibold text-gray-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleConfirmDestructive}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold"
              >
                {actionBusy ? 'Processing...' : 'Confirm & Proceed'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Supplier Registration & Certificate Verification Modal */}
      <SupplierRegistrationReviewModal
        registration={reviewSupplierReg}
        adminName={currentUser?.fullName || 'LinkRMG Admin'}
        onClose={() => setReviewSupplierRegId(null)}
        onUpdated={(updated) => {
          setSupplierRegistrations((prev) =>
            prev.map((r) => (r.id === updated.id ? updated : r))
          );
          if (updated.linkedSupplierId) {
            const mappedStatus: VerificationStatus =
              updated.adminStatus === 'Verified'
                ? 'verified'
                : updated.adminStatus === 'Rejected'
                  ? 'rejected'
                  : 'pending';
            updateSupplierVerification(
              updated.linkedSupplierId,
              mappedStatus,
              updated.adminRemarks
            );
          }
          showBanner(
            'success',
            `Updated "${updated.companyInfo.companyName}" (${updated.adminStatus}).`
          );
        }}
      />
    </div>
  );
};
