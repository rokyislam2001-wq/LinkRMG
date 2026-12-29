import {
  CertificateVerificationStatus,
  SupplierAdminStatus,
  SupplierRegistrationData,
} from '../types/supplierRegistration';
import { calculateSupplierCompletion } from './supplierRegistrationConstants';

/**
 * LinkRMG Supplier Registration Storage & Backend Integration Service
 *
 * FRONTEND PROTOTYPE:
 * Uses localStorage to persist drafts, submitted registrations, and admin
 * verification states cleanly across refreshes.
 *
 * BACKEND INTEGRATION POINTS (replace internals when connecting Node/Supabase API):
 *  - saveDraft()                -> PUT  /api/supplier-registrations/:id/draft
 *  - submitRegistration()       -> POST /api/supplier-registrations/:id/submit
 *  - listRegistrations()        -> GET  /api/supplier-registrations (admin/owner RBAC)
 *  - uploadAsset()              -> POST /api/uploads (S3 / Supabase Storage signed URL)
 *  - adminReviewRegistration()  -> PATCH /api/admin/supplier-registrations/:id/review (admin JWT required)
 *  - adminReviewCertificate()   -> PATCH /api/admin/supplier-registrations/:id/certifications/:certId (admin JWT required)
 *
 * SECURITY INVARIANT:
 * Uploaded certificates ALWAYS initialize with `verificationStatus: 'Pending Review'`.
 * Only an authorized LinkRMG admin action should ever transition a certificate or supplier
 * profile to `'Verified'`.
 */

const STORAGE_LIST_KEY = 'linkrmg_supplier_registrations_v1';
const DRAFT_KEY_PREFIX = 'linkrmg_supplier_active_draft_v1_';

function readAll(): SupplierRegistrationData[] {
  try {
    const raw = localStorage.getItem(STORAGE_LIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(items: SupplierRegistrationData[]): void {
  try {
    localStorage.setItem(STORAGE_LIST_KEY, JSON.stringify(items));
  } catch {
    // Handle storage quota gracefully when large base64 previews are attached
    const slimmed = items.map((item) => ({
      ...item,
      documentsGallery: {
        ...item.documentsGallery,
        productionVideos: item.documentsGallery.productionVideos.map((v) => ({
          ...v,
          url: v.url.startsWith('data:') && v.url.length > 150000 ? '' : v.url,
        })),
      },
    }));
    try {
      localStorage.setItem(STORAGE_LIST_KEY, JSON.stringify(slimmed));
    } catch {
      // ignore if still full
    }
  }
}

export const SupplierRegistrationService = {
  getDraft(ownerId: string): SupplierRegistrationData | null {
    try {
      const raw = localStorage.getItem(`${DRAFT_KEY_PREFIX}${ownerId}`);
      if (!raw) return null;
      return JSON.parse(raw) as SupplierRegistrationData;
    } catch {
      return null;
    }
  },

  saveDraft(data: SupplierRegistrationData): SupplierRegistrationData {
    const updated: SupplierRegistrationData = {
      ...data,
      lastSavedAt: new Date().toISOString(),
      completionPercentage: calculateSupplierCompletion(data),
    };
    try {
      localStorage.setItem(`${DRAFT_KEY_PREFIX}${data.ownerId}`, JSON.stringify(updated));
    } catch {
      // Ignore quota errors for oversized local previews
    }
    const existing = readAll();
    const idx = existing.findIndex((r) => r.id === updated.id);
    if (idx >= 0) {
      existing[idx] = updated;
      writeAll(existing);
    }
    return updated;
  },

  clearDraft(ownerId: string): void {
    try {
      localStorage.removeItem(`${DRAFT_KEY_PREFIX}${ownerId}`);
    } catch {
      // ignore
    }
  },

  listAll(): SupplierRegistrationData[] {
    return readAll();
  },

  getById(id: string): SupplierRegistrationData | null {
    return readAll().find((r) => r.id === id) || null;
  },

  getByOwnerId(ownerId: string): SupplierRegistrationData | null {
    const list = readAll().filter((r) => r.ownerId === ownerId);
    if (list.length === 0) return this.getDraft(ownerId);
    return list.sort((a, b) => b.lastSavedAt.localeCompare(a.lastSavedAt))[0];
  },

  getByLinkedSupplierId(supplierId: string): SupplierRegistrationData | null {
    return readAll().find((r) => r.linkedSupplierId === supplierId) || null;
  },

  upsert(record: SupplierRegistrationData): SupplierRegistrationData {
    const list = readAll();
    const idx = list.findIndex((r) => r.id === record.id);
    const updated: SupplierRegistrationData = {
      ...record,
      lastSavedAt: new Date().toISOString(),
      completionPercentage: calculateSupplierCompletion(record),
    };
    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.unshift(updated);
    }
    writeAll(list);
    return updated;
  },

  submitForReview(
    data: SupplierRegistrationData,
    actorName: string,
    linkedSupplierId?: string
  ): SupplierRegistrationData {
    const now = new Date().toISOString();
    // Enforce security invariant: any certificate not previously approved by an admin stays Pending Review
    const safeCertifications = data.certifications.map((cert) => ({
      ...cert,
      verificationStatus:
        cert.verifiedBy && cert.verificationStatus === 'Verified'
          ? 'Verified'
          : ('Pending Review' as CertificateVerificationStatus),
    }));

    const submitted: SupplierRegistrationData = {
      ...data,
      linkedSupplierId: linkedSupplierId || data.linkedSupplierId,
      certifications: safeCertifications,
      adminStatus: 'Pending Review',
      submittedAt: now,
      lastSavedAt: now,
      completionPercentage: calculateSupplierCompletion(data),
      auditTrail: [
        {
          id: `audit-${Date.now()}`,
          timestamp: now,
          actor: actorName || 'Supplier Representative',
          action: 'Submitted Supplier Registration for LinkRMG Admin Verification',
          remarks: `${safeCertifications.length} certificate(s) queued as Pending Review.`,
        },
        ...data.auditTrail,
      ],
    };

    const saved = this.upsert(submitted);
    this.clearDraft(data.ownerId);
    return saved;
  },

  /**
   * ADMIN-ONLY action: Update overall supplier registration status.
   * Caller must verify currentUser.role === 'admin'.
   */
  adminUpdateStatus(
    registrationId: string,
    newStatus: SupplierAdminStatus,
    adminName: string,
    remarks?: string
  ): SupplierRegistrationData | null {
    const target = this.getById(registrationId);
    if (!target) return null;
    const now = new Date().toISOString();
    const updated: SupplierRegistrationData = {
      ...target,
      adminStatus: newStatus,
      adminRemarks: remarks ?? target.adminRemarks,
      reviewedBy: adminName,
      reviewedAt: now,
      auditTrail: [
        {
          id: `audit-${Date.now()}`,
          timestamp: now,
          actor: `${adminName} (LinkRMG Admin)`,
          action: `Registration status updated to ${newStatus}`,
          remarks,
        },
        ...target.auditTrail,
      ],
    };
    return this.upsert(updated);
  },

  /**
   * ADMIN-ONLY action: Verify or reject an individual certificate.
   * Uploaded certificates never become verified automatically.
   */
  adminUpdateCertificateStatus(
    registrationId: string,
    certId: string,
    newStatus: CertificateVerificationStatus,
    adminName: string,
    remarks?: string
  ): SupplierRegistrationData | null {
    const target = this.getById(registrationId);
    if (!target) return null;
    const now = new Date().toISOString();
    const certName =
      target.certifications.find((c) => c.id === certId)?.certificateName || 'Certificate';

    const updated: SupplierRegistrationData = {
      ...target,
      certifications: target.certifications.map((c) =>
        c.id === certId
          ? {
              ...c,
              verificationStatus: newStatus,
              adminRemarks: remarks ?? c.adminRemarks,
              verifiedBy: newStatus === 'Verified' ? adminName : undefined,
              verifiedAt: newStatus === 'Verified' ? now : undefined,
            }
          : c
      ),
      auditTrail: [
        {
          id: `audit-${Date.now()}`,
          timestamp: now,
          actor: `${adminName} (LinkRMG Admin)`,
          action: `Certificate "${certName}" marked as ${newStatus}`,
          remarks,
        },
        ...target.auditTrail,
      ],
    };
    return this.upsert(updated);
  },
};
