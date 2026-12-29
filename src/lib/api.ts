import {
  AuditLog,
  BuyerRequest,
  Factory,
  IndustryInsight,
  Inquiry,
  Job,
  JobApplication,
  NotificationItem,
  Quotation,
  Supplier,
  SupplierProduct,
  UserProfile,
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
const LEGACY_CURRENT_USER_KEY = 'loomatrix_active_user_v1';

export function clearLegacySession(): void {
  try {
    localStorage.removeItem(LEGACY_CURRENT_USER_KEY);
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
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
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
  }) =>
    request<UserProfile>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password?: string }) =>
    request<UserProfile>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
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
};
