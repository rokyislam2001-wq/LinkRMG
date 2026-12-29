import {
  AdminOverviewStats,
  AdminPermission,
  AuditLog,
  BuyerRequest,
  Factory,
  IndustryInsight,
  Inquiry,
  Job,
  JobApplication,
  NotificationItem,
  Quotation,
  SiteSettings,
  Supplier,
  SupplierProduct,
  UserProfile,
  UserRole,
  VerificationStatus,
} from '../types';

export interface BootstrapPayload {
  profiles: UserProfile[];
  factories: Factory[];
  suppliers: Supplier[];
  buyerRequests: BuyerRequest[];
  quotations: Quotation[];
  inquiries: Inquiry[];
  jobs: Job[];
  applications: JobApplication[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
  insights: IndustryInsight[];
  savedFactoryIds: string[];
}

export const CURRENT_USER_KEY = 'loomatrix_active_user_v2';
export const AUTH_TOKEN_KEY = 'loomatrix_auth_token_v1';
const LEGACY_CURRENT_USER_KEY = 'loomatrix_active_user_v1';

export function clearLegacySession(): void {
  try {
    localStorage.removeItem(LEGACY_CURRENT_USER_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function getAuthToken(): string | undefined {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || undefined;
  } catch {
    return undefined;
  }
}

export function setAuthToken(token?: string): void {
  try {
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
    else localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Ignore storage access errors
  }
}

function getActiveUserId(): string | undefined {
  try {
    const raw = localStorage.getItem(CURRENT_USER_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    return typeof parsed?.id === 'string' ? parsed.id : undefined;
  } catch {
    return undefined;
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const userId = getActiveUserId();
  const token = getAuthToken();
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(userId ? { 'x-user-id': userId } : {}),
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    let message = text || res.statusText;
    let isJsonError = false;
    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed.error === 'string') {
        message = parsed.error;
        isJsonError = true;
      }
    } catch {
      // keep raw text
    }
    const err = new Error(message) as Error & { status?: number };
    if (isJsonError) {
      err.status = res.status;
    }
    throw err;
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Expected JSON response from API');
  }
  return res.json() as Promise<T>;
}

export const ApiClient = {
  getHealth: () => request<{ status: string; engine: string; counts: Record<string, number> }>('/api/health'),

  getBootstrap: (buyerId?: string) =>
    request<BootstrapPayload>(
      buyerId ? `/api/bootstrap?buyerId=${encodeURIComponent(buyerId)}` : '/api/bootstrap'
    ),

  getProfiles: () => request<UserProfile[]>('/api/profiles'),

  signup: (payload: {
    fullName: string;
    email: string;
    password: string;
    role: UserProfile['role'];
    companyName?: string;
    phone?: string;
    country?: string;
  }) =>
    request<UserProfile & { token?: string }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password?: string }) =>
    request<
      | (UserProfile & { token?: string; mfaRequired?: false })
      | { mfaRequired: true; mfaChallengeToken: string; email: string; role: UserRole }
    >('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyMfaLogin: (payload: { mfaChallengeToken: string; code: string }) =>
    request<UserProfile & { token?: string }>('/api/auth/mfa/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
      body: '{}',
    }),

  getMe: () => request<{ user: UserProfile }>('/api/auth/me'),

  getSignedPrivateFileUrl: (fileId: string, download = false) =>
    request<{ url: string; expiresInSeconds: number }>('/api/files/signed-url', {
      method: 'POST',
      body: JSON.stringify({ fileId, download }),
    }),

  upsertProfile: (profile: Partial<UserProfile> & { email: string }) =>
    request<UserProfile>('/api/profiles', {
      method: 'POST',
      body: JSON.stringify(profile),
    }),

  updateProfileAdmin: (
    profileId: string,
    updates: { role?: UserProfile['role']; accountStatus?: UserProfile['accountStatus'] },
    actor?: { id?: string; fullName?: string }
  ) =>
    request<{ profile: UserProfile; auditLog: AuditLog | null }>(
      `/api/profiles/${encodeURIComponent(profileId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ ...updates, actor }),
      }
    ),

  checkDuplicateFactory: (params: {
    name?: string;
    registrationNumber?: string;
    district?: string;
    excludeId?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params.name) qs.set('name', params.name);
    if (params.registrationNumber) qs.set('registrationNumber', params.registrationNumber);
    if (params.district) qs.set('district', params.district);
    if (params.excludeId) qs.set('excludeId', params.excludeId);
    return request<{ isDuplicate: boolean; reason?: string }>(`/api/factories/check-duplicate?${qs.toString()}`);
  },

  uploadFile: (payload: {
    filename: string;
    mimeType: string;
    dataBase64: string;
    purpose: string;
    isPrivate: boolean;
    factoryId?: string;
    userId?: string;
  }) =>
    request<{
      id: string;
      ownerId: string;
      purpose: string;
      isPrivate: boolean;
      originalName: string;
      mimeType: string;
      sizeBytes: number;
      url: string;
      createdAt: string;
    }>('/api/uploads', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getPrivateFileUrl: (fileId: string, download = false) => {
    const uid = getActiveUserId();
    const qs = new URLSearchParams();
    if (uid) qs.set('userId', uid);
    if (download) qs.set('download', '1');
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return `/api/files/private/${encodeURIComponent(fileId)}${suffix}`;
  },

  createFactory: (factory: Factory, actor?: { id?: string; fullName?: string }) =>
    request<{ factory: Factory; auditLog: AuditLog }>('/api/factories', {
      method: 'POST',
      body: JSON.stringify({ ...factory, actor }),
    }),

  updateFactory: (factory: Factory) =>
    request<Factory>(`/api/factories/${encodeURIComponent(factory.id)}`, {
      method: 'PUT',
      body: JSON.stringify(factory),
    }),

  updateFactoryVerification: (
    factoryId: string,
    status: VerificationStatus,
    auditNote?: string,
    actor?: { id?: string; fullName?: string }
  ) =>
    request<{ updatedAt: string; auditLog: AuditLog; notification: NotificationItem | null }>(
      `/api/factories/${encodeURIComponent(factoryId)}/verification`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, auditNote, actor }),
      }
    ),

  verifyCertification: (
    factoryId: string,
    certId: string,
    status: VerificationStatus,
    remarks?: string,
    actor?: { id?: string; fullName?: string }
  ) =>
    request<{ updatedAt: string; auditLog: AuditLog; notification: NotificationItem | null }>(
      `/api/factories/${encodeURIComponent(factoryId)}/certifications/${encodeURIComponent(certId)}/verification`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, remarks, actor }),
      }
    ),

  verifyFactoryDocument: (
    factoryId: string,
    docId: string,
    status: VerificationStatus,
    remarks?: string,
    actor?: { id?: string; fullName?: string }
  ) =>
    request<{ updatedAt: string; auditLog: AuditLog; notification: NotificationItem | null }>(
      `/api/factories/${encodeURIComponent(factoryId)}/documents/${encodeURIComponent(docId)}/verification`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, remarks, actor }),
      }
    ),

  createSupplier: (supplier: Supplier) =>
    request<Supplier>('/api/suppliers', {
      method: 'POST',
      body: JSON.stringify(supplier),
    }),

  addSupplierProduct: (supplierId: string, product: SupplierProduct) =>
    request<SupplierProduct>(`/api/suppliers/${encodeURIComponent(supplierId)}/products`, {
      method: 'POST',
      body: JSON.stringify(product),
    }),

  updateSupplierVerification: (
    supplierId: string,
    status: VerificationStatus,
    auditNote?: string,
    actor?: { id?: string; fullName?: string }
  ) =>
    request<{ id: string; status: VerificationStatus; auditLog: AuditLog; notification: NotificationItem | null }>(
      `/api/suppliers/${encodeURIComponent(supplierId)}/verification`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, auditNote, actor }),
      }
    ),

  createRfq: (rfq: BuyerRequest) =>
    request<{ rfq: BuyerRequest; notification: NotificationItem }>('/api/rfqs', {
      method: 'POST',
      body: JSON.stringify(rfq),
    }),

  updateRfqStatus: (
    rfqId: string,
    status: BuyerRequest['status'],
    actor?: { id?: string; fullName?: string }
  ) =>
    request<{ id: string; status: BuyerRequest['status']; auditLog: AuditLog }>(
      `/api/rfqs/${encodeURIComponent(rfqId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, actor }),
      }
    ),

  createQuotation: (quotation: Quotation) =>
    request<{ quotation: Quotation; notification: NotificationItem | null }>('/api/quotations', {
      method: 'POST',
      body: JSON.stringify(quotation),
    }),

  updateQuotationStatus: (quoteId: string, status: Quotation['status']) =>
    request<{ id: string; status: Quotation['status'] }>(`/api/quotations/${encodeURIComponent(quoteId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  createInquiry: (inquiry: Inquiry) =>
    request<{ inquiry: Inquiry; notification: NotificationItem }>('/api/inquiries', {
      method: 'POST',
      body: JSON.stringify(inquiry),
    }),

  updateInquiryStatus: (inquiryId: string, status: Inquiry['status']) =>
    request<{ id: string; status: Inquiry['status'] }>(`/api/inquiries/${encodeURIComponent(inquiryId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getSavedFactoryIds: (buyerId: string) =>
    request<string[]>(`/api/saved-factories?buyerId=${encodeURIComponent(buyerId)}`),

  toggleSavedFactory: (buyerId: string, factoryId: string) =>
    request<{ savedFactoryIds: string[] }>('/api/saved-factories/toggle', {
      method: 'POST',
      body: JSON.stringify({ buyerId, factoryId }),
    }),

  createJob: (job: Job) =>
    request<Job>('/api/jobs', {
      method: 'POST',
      body: JSON.stringify(job),
    }),

  updateJobStatus: (
    jobId: string,
    status: Job['status'],
    actor?: { id?: string; fullName?: string }
  ) =>
    request<{ id: string; status: Job['status']; auditLog: AuditLog }>(
      `/api/jobs/${encodeURIComponent(jobId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, actor }),
      }
    ),

  createJobApplication: (application: JobApplication) =>
    request<{ application: JobApplication; notification: NotificationItem | null }>('/api/applications', {
      method: 'POST',
      body: JSON.stringify(application),
    }),

  markNotificationRead: (notificationId: string) =>
    request<{ id: string; readAt: string }>(`/api/notifications/${encodeURIComponent(notificationId)}/read`, {
      method: 'PATCH',
    }),

  resetDatabase: (buyerId?: string) =>
    request<BootstrapPayload>('/api/reset', {
      method: 'POST',
      body: JSON.stringify({ buyerId }),
    }),

  // Dedicated Super Admin & RBAC Governance Endpoints
  getAdminOverview: () => request<AdminOverviewStats>('/api/admin/overview'),

  getAdminReports: () =>
    request<{
      dailyRegistrations: Array<{ period: string; users: number; factories: number; suppliers: number; buyers: number; total: number }>;
      monthlyRegistrations: Array<{ period: string; users: number; factories: number; suppliers: number; buyers: number; total: number }>;
      factoriesByLocation: Array<{ district: string; count: number }>;
      statusCounts: { approved: number; pending: number; rejected: number; suspended: number };
      userGrowth: Array<{ period: string; users: number }>;
      adminActivity: Array<{ actorName: string; actions: number }>;
    }>('/api/admin/reports'),

  downloadAdminCsv: async (dataset: 'factories' | 'suppliers' | 'buyers' | 'users' | 'audit_logs') => {
    const token = getAuthToken();
    const res = await fetch(`/api/admin/export?dataset=${encodeURIComponent(dataset)}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({ error: 'Export failed.' }));
      throw new Error(errData.error || 'Export failed.');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `linkrmg-${dataset}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  getAdminUsers: () => request<{ users: UserProfile[] }>('/api/admin/users'),

  editUserAdmin: (
    userId: string,
    updates: { fullName?: string; companyName?: string; phone?: string; country?: string; internalNotes?: string }
  ) =>
    request<{ profile: UserProfile; auditLog: AuditLog }>(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),

  deleteUserAdmin: (userId: string) =>
    request<{ deletedId: string; auditLog: AuditLog }>(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
    }),

  getAdminStaffList: () =>
    request<{ admins: Array<UserProfile & { activityCount: number }> }>('/api/admin/admins'),

  createStaffAdmin: (payload: {
    fullName: string;
    email: string;
    password: string;
    role: 'admin' | 'moderator';
    companyName?: string;
    permissions: AdminPermission[];
  }) =>
    request<{ admin: UserProfile & { activityCount: number }; auditLog: AuditLog }>('/api/admin/admins', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateStaffAdmin: (
    targetId: string,
    payload: {
      role?: 'admin' | 'moderator';
      accountStatus?: 'active' | 'suspended';
      permissions?: AdminPermission[];
      newPassword?: string;
    }
  ) =>
    request<{ admin: UserProfile; auditLog: AuditLog }>(`/api/admin/admins/${encodeURIComponent(targetId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  revokeStaffAdmin: (targetId: string, deleteAccount = false) =>
    request<{ auditLog: AuditLog; deleted: boolean }>(
      `/api/admin/admins/${encodeURIComponent(targetId)}${deleteAccount ? '?deleteAccount=1' : ''}`,
      { method: 'DELETE' }
    ),

  editFactoryAdmin: (
    factoryId: string,
    updates: {
      name?: string;
      district?: string;
      address?: string;
      contactEmail?: string;
      contactPhone?: string;
      totalWorkers?: number;
      internalNotes?: string;
      adminRemarks?: string;
    }
  ) =>
    request<{ factory: Factory; auditLog: AuditLog }>(`/api/admin/factories/${encodeURIComponent(factoryId)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),

  deleteFactoryAdmin: (factoryId: string) =>
    request<{ deletedId: string; auditLog: AuditLog }>(`/api/admin/factories/${encodeURIComponent(factoryId)}`, {
      method: 'DELETE',
    }),

  editSupplierAdmin: (
    supplierId: string,
    updates: {
      companyName?: string;
      category?: string;
      district?: string;
      contactEmail?: string;
      contactPhone?: string;
      internalNotes?: string;
    }
  ) =>
    request<{ supplier: Supplier; auditLog: AuditLog }>(`/api/admin/suppliers/${encodeURIComponent(supplierId)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),

  deleteSupplierAdmin: (supplierId: string) =>
    request<{ deletedId: string; auditLog: AuditLog }>(`/api/admin/suppliers/${encodeURIComponent(supplierId)}`, {
      method: 'DELETE',
    }),

  recommendDecision: (payload: {
    entityType: 'factory' | 'supplier' | 'buyer';
    entityId: string;
    action: 'approve' | 'reject' | null;
    note?: string;
    internalNotes?: string;
  }) =>
    request<{ auditLog: AuditLog }>('/api/admin/recommend', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAdminBuyers: () =>
    request<{
      buyers: Array<
        UserProfile & {
          rfqCount: number;
          inquiryCount: number;
          recentRfqs: Array<{ id: string; product_type: string; status: string; created_at: string }>;
          documents: any[];
        }
      >;
    }>('/api/admin/buyers'),

  verifyBuyerAdmin: (
    buyerId: string,
    payload: {
      status?: VerificationStatus;
      accountStatus?: 'active' | 'suspended';
      remarks?: string;
      internalNotes?: string;
    }
  ) =>
    request<{ buyer: any; auditLog: AuditLog }>(`/api/admin/buyers/${encodeURIComponent(buyerId)}/verification`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getAdminDocuments: () =>
    request<{
      documents: Array<{
        id: string;
        kind: 'factory_certification' | 'factory_document' | 'entity_document';
        entityType: 'factory' | 'supplier' | 'buyer';
        entityId: string;
        entityName: string;
        documentType: string;
        title: string;
        fileId?: string;
        fileName: string;
        fileUrl?: string;
        mimeType?: string;
        sizeBytes?: number;
        expiryDate?: string;
        verificationStatus: VerificationStatus;
        adminRemarks?: string;
        internalNotes?: string;
        verifiedBy?: string;
        verifiedAt?: string;
        createdAt: string;
      }>;
    }>('/api/admin/documents'),

  reviewEntityDocument: (
    docId: string,
    payload: { status: VerificationStatus; remarks?: string; internalNotes?: string }
  ) =>
    request<{ auditLog: AuditLog }>(`/api/admin/documents/${encodeURIComponent(docId)}/verification`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getSiteSettings: () => request<{ settings: SiteSettings }>('/api/admin/settings'),

  updateSiteSettings: (updates: Partial<SiteSettings>) =>
    request<{ settings: SiteSettings; auditLog: AuditLog }>('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),

  beginMfaSetup: () =>
    request<{ secret: string; otpauthUri: string }>('/api/admin/security/mfa/setup', {
      method: 'POST',
      body: '{}',
    }),

  enableMfaSetup: (code: string) =>
    request<{ enabled: boolean; backupCodes: string[]; auditLog: AuditLog }>('/api/admin/security/mfa/enable', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  disableMfaSetup: (code: string) =>
    request<{ enabled: boolean; auditLog: AuditLog }>('/api/admin/security/mfa/disable', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  getStaffSessions: () =>
    request<{
      sessions: Array<{
        id: string;
        userId: string;
        email: string;
        fullName: string;
        role: UserRole;
        ipAddress?: string;
        userAgent?: string;
        createdAt: string;
        expiresAt: string;
        isCurrent: boolean;
      }>;
    }>('/api/admin/security/sessions'),

  revokeStaffSession: (sessionId: string) =>
    request<{ auditLog: AuditLog }>(`/api/admin/security/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    }),
};
