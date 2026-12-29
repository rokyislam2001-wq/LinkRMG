import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  Check,
  CheckCircle2,
  Cpu,
  Eye,
  FileLock2,
  Images,
  Layers,
  Lock,
  Save,
  Send,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { Factory } from '../types';
import { calculateProfileCompletion } from '../lib/factoryConstants';
import { ApiClient } from '../lib/api';
import { BrandLogo } from '../components/common/BrandLogo';
import { Modal } from '../components/common/Modal';
import { VerificationBadge } from '../components/common/Badge';
import {
  WizardStepBasicInfo,
  WizardStepCertifications,
} from '../components/factory-wizard/WizardStepsBasic';
import {
  WizardStepMachineryInfra,
  WizardStepProduction,
} from '../components/factory-wizard/WizardStepsProduction';
import {
  WizardStepDocuments,
  WizardStepGalleryMedia,
} from '../components/factory-wizard/WizardStepsMediaDocs';
import { FactoryProfilePreview } from '../components/factory-wizard/FactoryProfilePreview';

const STEPS = [
  { id: 1, title: 'Basic Information', subtitle: 'Entity, address & contacts', icon: Building2 },
  { id: 2, title: 'Compliance & Certs', subtitle: 'BSCI, WRAP, GOTS, expiry', icon: Award },
  { id: 3, title: 'Production Info', subtitle: 'Categories, MOQ & shifts', icon: Layers },
  { id: 4, title: 'Machinery & Infra', subtitle: 'Equipment & safety', icon: Cpu },
  { id: 5, title: 'Gallery & Media', subtitle: 'Photos, video & brochure', icon: Images },
  { id: 6, title: 'Legal Documents', subtitle: 'Private license vault', icon: FileLock2 },
  { id: 7, title: 'Preview & Submit', subtitle: 'Public B2B preview', icon: Eye },
];

const DRAFT_STORAGE_PREFIX = 'linkrmg_factory_wizard_draft_v1_';

function createEmptyFactory(ownerId: string, contactEmail = '', contactPhone = ''): Factory {
  const now = new Date().toISOString();
  const id = `fac-${Date.now()}`;
  return {
    id,
    ownerId,
    name: '',
    slug: `factory-${Date.now()}`,
    tagline: '',
    description: '',
    registrationNumber: '',
    ownershipType: 'Private Limited Company',
    factoryType: '100% Export-Oriented Unit',
    address: '',
    division: 'Dhaka',
    district: 'Gazipur',
    upazila: 'Gazipur Sadar',
    industrialArea: 'Gazipur Sadar',
    googleMapsUrl: '',
    manufacturingTypes: ['Knitwear'],
    yearEstablished: 2018,
    totalWorkers: 500,
    buildingAreaSqft: 65000,
    authorizedPersonName: '',
    authorizedPersonDesignation: '',
    complianceScore: 70,
    completionPercentage: 0,
    website: '',
    contactEmail,
    contactPhone,
    verificationStatus: 'draft',
    coverImage:
      'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1200&q=80',
    logoUrl: undefined,
    introVideoUrl: '',
    profilePdfUrl: '',
    brochureUrl: '',
    productionLines: 10,
    workingShifts: 1,
    exportCountries: ['EU / Germany'],
    sampleDevelopment: true,
    customManufacturing: true,
    images: [],
    capabilities: [],
    machinery: [],
    certifications: [],
    infrastructure: {
      factoryId: id,
      floorAreaSqft: 65000,
      warehouseFacilities: true,
      warehouseDetails: '',
      generatorBackup: true,
      generatorCapacity: '',
      fireSafetySystem: true,
      fireSafetyDetails: '',
      etpFacility: false,
      etpCapacity: '',
      wasteManagement: true,
      wasteDetails: '',
      medicalFacilities: true,
      canteenFacilities: true,
      workerSafetyFacilities: '',
    },
    gallery: [],
    documents: [],
    verificationLogs: [],
    createdAt: now,
    updatedAt: now,
  };
}

export const FactoryRegisterPage: React.FC = () => {
  const { id: paramId } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { currentUser, role, register, switchRole } = useAuth();
  const { factories, saveFactoryWizard } = useData();

  const [ownerSetupName, setOwnerSetupName] = useState('');
  const [ownerSetupEmail, setOwnerSetupEmail] = useState('');
  const [ownerSetupPhone, setOwnerSetupPhone] = useState('');
  const [ownerSetupPassword, setOwnerSetupPassword] = useState('');
  const [ownerSetupError, setOwnerSetupError] = useState<string | null>(null);
  const [ownerSetupLoading, setOwnerSetupLoading] = useState(false);

  const editId = paramId || searchParams.get('edit') || undefined;
  const existingFactory = useMemo(
    () => (editId ? factories.find((f) => f.id === editId) : undefined),
    [editId, factories]
  );

  const [step, setStep] = useState<number>(1);
  const [isNewRecord, setIsNewRecord] = useState<boolean>(() => !existingFactory);
  const [draft, setDraft] = useState<Factory>(() => {
    if (existingFactory) return existingFactory;
    const userId = currentUser?.id || 'user-factory-1';
    try {
      const cached = localStorage.getItem(`${DRAFT_STORAGE_PREFIX}${userId}`);
      if (cached) return JSON.parse(cached) as Factory;
    } catch {
      // ignore invalid cache
    }
    return createEmptyFactory(userId, currentUser?.email || '', currentUser?.phone || '');
  });

  const [saving, setSaving] = useState(false);
  const [autoSaveLabel, setAutoSaveLabel] = useState<string>('Auto-save ready');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [previewBuyerView, setPreviewBuyerView] = useState(true);

  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasEditedRef = useRef(false);

  // Sync if navigating to /factories/edit/:id after bootstrap finishes
  useEffect(() => {
    if (existingFactory && draft.id !== existingFactory.id) {
      setDraft(existingFactory);
      setIsNewRecord(false);
    }
  }, [existingFactory, draft.id]);

  const notify = (text: string, isError = false) => {
    setBanner({ type: isError ? 'error' : 'success', text });
    setTimeout(() => setBanner(null), 4000);
  };

  const completionPct = useMemo(() => calculateProfileCompletion(draft), [draft]);

  // Duplicate detection on name / registrationNumber
  useEffect(() => {
    if (!draft.name.trim() && !draft.registrationNumber?.trim()) {
      setDuplicateWarning(null);
      return;
    }
    const timer = setTimeout(() => {
      ApiClient.checkDuplicateFactory({
        name: draft.name,
        registrationNumber: draft.registrationNumber,
        district: draft.district,
        excludeId: isNewRecord ? '' : draft.id,
      })
        .then((res) => {
          setDuplicateWarning(res.isDuplicate ? res.reason || 'Duplicate factory detected.' : null);
        })
        .catch(() => {
          const localMatch = factories.find(
            (f) =>
              f.id !== draft.id &&
              ((draft.registrationNumber &&
                f.registrationNumber &&
                f.registrationNumber.trim().toLowerCase() === draft.registrationNumber.trim().toLowerCase()) ||
                (f.name.trim().toLowerCase() === draft.name.trim().toLowerCase() &&
                  f.district.trim().toLowerCase() === draft.district.trim().toLowerCase()))
          );
          setDuplicateWarning(
            localMatch
              ? `A factory matching "${localMatch.name}" (${localMatch.district}) already exists.`
              : null
          );
        });
    }, 350);
    return () => clearTimeout(timer);
  }, [draft.name, draft.registrationNumber, draft.district, draft.id, isNewRecord, factories]);

  const updateDraft = (patch: Partial<Factory>) => {
    hasEditedRef.current = true;
    setValidationError(null);
    setDraft((prev) => {
      const next = {
        ...prev,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      if (patch.name && isNewRecord) {
        next.slug =
          patch.name
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || prev.slug;
      }
      next.completionPercentage = calculateProfileCompletion(next);
      try {
        if (isNewRecord) {
          localStorage.setItem(
            `${DRAFT_STORAGE_PREFIX}${currentUser?.id || 'user-factory-1'}`,
            JSON.stringify(next)
          );
        }
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  // Auto-save to SQLite database when editing an existing factory or after initial draft save
  useEffect(() => {
    if (!hasEditedRef.current) return;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);

    autoSaveTimerRef.current = setTimeout(async () => {
      if (isNewRecord && !draft.name.trim()) return;
      if (isNewRecord) {
        setAutoSaveLabel('Draft cached locally');
        return;
      }
      setAutoSaveLabel('Auto-saving...');
      const res = await saveFactoryWizard(draft, false);
      if (res.ok) {
        setAutoSaveLabel(`Auto-saved at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
      } else {
        setAutoSaveLabel('Auto-save paused');
      }
    }, 1500);

    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, [draft, isNewRecord]);

  const validateStep = (targetStep: number): string | null => {
    if (targetStep === 1) {
      if (!draft.name.trim()) return 'Factory / Company Name is required.';
      if (!draft.address.trim()) return 'Full Factory Address is required.';
      if (!draft.district.trim()) return 'District is required.';
      if (!draft.contactEmail.trim()) return 'Business Email is required.';
      if (!draft.contactPhone.trim()) return 'Contact Number is required.';
      if (draft.description.trim().length < 30) {
        return 'Please provide a Factory Description of at least 30 characters.';
      }
      if (draft.manufacturingTypes.length === 0) {
        return 'Select at least one manufacturing specialization.';
      }
    }
    if (targetStep === 2) {
      for (const cert of draft.certifications) {
        if (!cert.issuer.trim()) {
          return `Please provide the issuing organization for "${cert.certificationName || cert.certificationType}".`;
        }
      }
    }
    if (targetStep === 3) {
      for (const cap of draft.capabilities) {
        if (!cap.productCategory.trim()) {
          return 'Every production capability entry must have a Product Category name.';
        }
        if (cap.monthlyCapacity <= 0 || cap.minimumOrderQuantity <= 0 || cap.leadTimeDays <= 0) {
          return `Capacity, MOQ, and lead time must be positive numbers for "${cap.productCategory}".`;
        }
      }
    }
    if (targetStep === 4) {
      for (const m of draft.machinery) {
        if (!m.machineType.trim()) {
          return 'Every machinery record must have a Machine Name.';
        }
        if (m.quantity <= 0) {
          return `Quantity must be at least 1 for "${m.machineType}".`;
        }
      }
    }
    return null;
  };

  const stepCompleteMap: Record<number, boolean> = {
    1: Boolean(draft.name.trim() && draft.address.trim() && draft.district.trim() && draft.description.trim().length >= 30),
    2: draft.certifications.length > 0,
    3: draft.capabilities.length > 0,
    4: draft.machinery.length > 0,
    5: (draft.gallery?.length || 0) > 0,
    6: (draft.documents?.length || 0) > 0,
    7: completionPct >= 60,
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setValidationError(err);
      return;
    }
    setValidationError(null);
    setStep((prev) => Math.min(STEPS.length, prev + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrevious = () => {
    setValidationError(null);
    setStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const persistFactory = async (targetStatus: 'draft' | 'submitted') => {
    if (targetStatus === 'draft') {
      if (!draft.name.trim()) {
        setValidationError('Enter at least a Factory / Company Name before saving a draft.');
        return;
      }
    } else {
      for (let s = 1; s <= 4; s += 1) {
        const err = validateStep(s);
        if (err) {
          setStep(s);
          setValidationError(err);
          return;
        }
      }
      if (draft.capabilities.length === 0) {
        setStep(3);
        setValidationError('Add at least one production category before submitting for verification.');
        return;
      }
    }

    setSaving(true);
    setValidationError(null);
    const payload: Factory = {
      ...draft,
      ownerId: isNewRecord ? (currentUser?.id || draft.ownerId) : draft.ownerId,
      verificationStatus: targetStatus,
      completionPercentage: completionPct,
    };

    const res = await saveFactoryWizard(payload, isNewRecord);
    setSaving(false);

    if (!res.ok || !res.factory) {
      setValidationError(res.error || 'Failed to save factory profile.');
      notify(res.error || 'Failed to save factory profile.', true);
      return;
    }

    setDraft(res.factory);
    setIsNewRecord(false);
    try {
      localStorage.removeItem(`${DRAFT_STORAGE_PREFIX}${currentUser?.id || 'user-factory-1'}`);
    } catch {
      // ignore
    }

    if (targetStatus === 'draft') {
      setAutoSaveLabel('Draft saved to database');
      notify('Factory draft saved! You can safely continue later.');
    } else {
      setAutoSaveLabel('Submitted for Admin Review');
      notify('Factory profile submitted for LinkRMG Admin verification!');
      setTimeout(() => navigate('/dashboard/factory'), 1100);
    }
  };

  const handleInlineFactoryAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setOwnerSetupError(null);
    if (ownerSetupPassword.length < 6) {
      setOwnerSetupError('Password must be at least 6 characters.');
      return;
    }
    setOwnerSetupLoading(true);
    const res = await register({
      fullName: ownerSetupName,
      email: ownerSetupEmail,
      phone: ownerSetupPhone,
      password: ownerSetupPassword,
      role: 'factory',
    });
    setOwnerSetupLoading(false);
    if (!res.ok) {
      setOwnerSetupError(res.error || 'Could not initialize factory owner session.');
      return;
    }
    updateDraft({
      authorizedPersonName: ownerSetupName,
      contactEmail: ownerSetupEmail,
      contactPhone: ownerSetupPhone,
    });
  };

  // RBAC Guard: only Factory Owners & Admins can register/edit factories
  if (role !== 'factory' && role !== 'admin' && role !== 'super_admin') {
    return (
      <div className="bg-surface-muted min-h-screen py-14 px-4 flex items-center justify-center">
        <div className="max-w-xl w-full bg-white rounded-3xl p-8 border border-gray-200 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-rmg-900 text-lime-accent flex items-center justify-center mx-auto">
              <Building2 className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-extrabold text-gray-900">Factory Registration</h1>
            <p className="text-xs text-gray-600 leading-relaxed max-w-md mx-auto">
              Set up your factory representative credentials below to launch the 7-step Factory Registration Wizard, or continue with a demo factory owner account.
            </p>
          </div>

          {ownerSetupError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
              {ownerSetupError}
            </div>
          )}

          <form onSubmit={handleInlineFactoryAccount} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Authorized Person Name *</label>
                <input
                  type="text"
                  required
                  value={ownerSetupName}
                  onChange={(e) => setOwnerSetupName(e.target.value)}
                  placeholder="e.g. Zahid Rahman"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Business Email *</label>
                <input
                  type="email"
                  required
                  value={ownerSetupEmail}
                  onChange={(e) => setOwnerSetupEmail(e.target.value)}
                  placeholder="owner@factory.com.bd"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Contact Number *</label>
                <input
                  type="tel"
                  required
                  value={ownerSetupPhone}
                  onChange={(e) => setOwnerSetupPhone(e.target.value)}
                  placeholder="+880 1819-000000"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Portal Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={ownerSetupPassword}
                  onChange={(e) => setOwnerSetupPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={ownerSetupLoading}
              className="w-full py-3 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold flex items-center justify-center gap-2 shadow-sm"
            >
              <span>{ownerSetupLoading ? 'Starting Factory Registration...' : 'Continue to Factory Registration Wizard →'}</span>
            </button>
          </form>

          <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <button
              type="button"
              onClick={() => switchRole('factory')}
              className="px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
              <span>Try Demo Factory Owner</span>
            </button>
            <Link to="/login" className="font-bold text-rmg-800 hover:underline">
              Already registered? Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface-muted min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Bar */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="hidden sm:block">
              <BrandLogo size="sm" theme="light" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
                  {isNewRecord ? 'Register New RMG Factory' : `Manage Profile: ${draft.name || 'Factory'}`}
                </h1>
                <VerificationBadge status={draft.verificationStatus} size="sm" />
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Step {step} of {STEPS.length} • {autoSaveLabel}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsPreviewModalOpen(true)}
              className="px-3.5 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Eye className="w-4 h-4 text-rmg-800" />
              <span>Live Profile Preview</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => persistFactory('draft')}
              className="px-4 py-2 rounded-xl border border-rmg-800 text-rmg-900 bg-rmg-50 hover:bg-rmg-100 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save as Draft'}</span>
            </button>

            <Link
              to="/dashboard/factory"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:text-gray-900"
            >
              ← Dashboard
            </Link>
          </div>
        </div>

        {banner && (
          <div
            className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
              banner.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            {banner.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
        )}

        {draft.adminRemarks && (draft.verificationStatus === 'needs_correction' || draft.verificationStatus === 'rejected') && (
          <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-sky-950 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Admin Verification Feedback</strong>
              <span>{draft.adminRemarks}</span>
            </div>
          </div>
        )}

        {/* Main 2-Column Wizard Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Navigation Panel */}
          <aside className="lg:col-span-4 xl:col-span-3 bg-rmg-900 text-white rounded-3xl p-5 shadow-md space-y-6 lg:sticky lg:top-24">
            {/* Completion Meter */}
            <div className="p-4 rounded-2xl bg-rmg-950/70 border border-rmg-800 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-rmg-200">Profile Completion</span>
                <span className="text-lime-accent text-sm font-black">{completionPct}%</span>
              </div>
              <div className="w-full bg-rmg-800 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-lime-accent h-2.5 rounded-full transition-all duration-500"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <p className="text-[11px] text-rmg-200 leading-snug">
                Complete all modules before submitting for faster LinkRMG compliance approval.
              </p>
            </div>

            {/* Step List */}
            <nav className="space-y-1.5">
              {STEPS.map((s) => {
                const Icon = s.icon;
                const isActive = step === s.id;
                const isDone = stepCompleteMap[s.id];
                return (
                  <button
                    type="button"
                    key={s.id}
                    onClick={() => {
                      setValidationError(null);
                      setStep(s.id);
                    }}
                    className={`w-full p-3 rounded-2xl text-left transition-all flex items-center gap-3 ${
                      isActive
                        ? 'bg-white text-rmg-950 shadow-sm'
                        : 'hover:bg-rmg-800/80 text-rmg-100'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isActive
                          ? 'bg-rmg-900 text-lime-accent'
                          : isDone
                          ? 'bg-emerald-600/30 text-lime-accent'
                          : 'bg-rmg-800 text-rmg-300'
                      }`}
                    >
                      {isDone && !isActive ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold truncate">
                        {s.id}. {s.title}
                      </div>
                      <div className={`text-[10px] truncate ${isActive ? 'text-gray-500' : 'text-rmg-300'}`}>
                        {s.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Wizard Content Area */}
          <section className="lg:col-span-8 xl:col-span-9 bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6">
            {validationError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{validationError}</span>
              </div>
            )}

            {step === 1 && (
              <WizardStepBasicInfo
                factory={draft}
                onChange={updateDraft}
                duplicateWarning={duplicateWarning}
                onUploadNotify={notify}
                currentUserId={currentUser?.id}
              />
            )}

            {step === 2 && (
              <WizardStepCertifications
                factory={draft}
                onChange={updateDraft}
                onUploadNotify={notify}
                currentUserId={currentUser?.id}
              />
            )}

            {step === 3 && <WizardStepProduction factory={draft} onChange={updateDraft} />}

            {step === 4 && (
              <WizardStepMachineryInfra
                factory={draft}
                onChange={updateDraft}
                onUploadNotify={notify}
                currentUserId={currentUser?.id}
              />
            )}

            {step === 5 && (
              <WizardStepGalleryMedia
                factory={draft}
                onChange={updateDraft}
                onUploadNotify={notify}
                currentUserId={currentUser?.id}
              />
            )}

            {step === 6 && (
              <WizardStepDocuments
                factory={draft}
                onChange={updateDraft}
                onUploadNotify={notify}
                currentUserId={currentUser?.id}
              />
            )}

            {step === 7 && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-200">
                  <div>
                    <h2 className="text-xl font-extrabold text-gray-900">Live Public Profile Preview &amp; Submission</h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Review how international buyers will evaluate your factory profile before submitting for verification.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 bg-surface-muted p-1 rounded-xl border border-gray-200 text-xs">
                    <button
                      type="button"
                      onClick={() => setPreviewBuyerView(true)}
                      className={`px-3 py-1.5 rounded-lg font-bold ${
                        previewBuyerView ? 'bg-rmg-900 text-white' : 'text-gray-600'
                      }`}
                    >
                      Buyer Public View
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewBuyerView(false)}
                      className={`px-3 py-1.5 rounded-lg font-bold ${
                        !previewBuyerView ? 'bg-rmg-900 text-white' : 'text-gray-600'
                      }`}
                    >
                      Owner Full View
                    </button>
                  </div>
                </div>

                <FactoryProfilePreview
                  factory={draft}
                  isPublicBuyerView={previewBuyerView}
                  onSendInquiry={() => notify('Buyer inquiry modal triggers on the live public profile.')}
                  onRequestRfq={() => notify('Buyer RFQ modal triggers on the live public profile.')}
                />
              </div>
            )}

            {/* Footer Navigation Controls */}
            <div className="pt-6 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handlePrevious}
                disabled={step === 1}
                className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 text-xs font-bold text-gray-700 inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => persistFactory('draft')}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 bg-surface-muted hover:bg-gray-100 text-xs font-bold text-gray-800 inline-flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4 text-rmg-800" />
                  <span>Save &amp; Continue Later</span>
                </button>

                {step < STEPS.length ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-5 py-2.5 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                  >
                    <span>Next Step</span>
                    <ArrowRight className="w-4 h-4 text-lime-accent" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => persistFactory('submitted')}
                    className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm"
                  >
                    <Send className="w-4 h-4 text-lime-accent" />
                    <span>{saving ? 'Submitting...' : 'Submit for Admin Verification'}</span>
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Standalone Live Preview Modal */}
      <Modal
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        title="Live Public Factory Profile Preview"
        description="Toggle between what international buyers see (approved info only) and your full owner preview."
        maxWidth="4xl"
      >
        <div className="space-y-4">
          <div className="flex justify-end">
            <div className="flex items-center gap-2 bg-surface-muted p-1 rounded-xl border border-gray-200 text-xs">
              <button
                type="button"
                onClick={() => setPreviewBuyerView(true)}
                className={`px-3 py-1.5 rounded-lg font-bold ${
                  previewBuyerView ? 'bg-rmg-900 text-white' : 'text-gray-600'
                }`}
              >
                Buyer Public View
              </button>
              <button
                type="button"
                onClick={() => setPreviewBuyerView(false)}
                className={`px-3 py-1.5 rounded-lg font-bold ${
                  !previewBuyerView ? 'bg-rmg-900 text-white' : 'text-gray-600'
                }`}
              >
                Owner Full View
              </button>
            </div>
          </div>

          <FactoryProfilePreview
            factory={draft}
            isPublicBuyerView={previewBuyerView}
            onSendInquiry={() => notify('Preview mode: Direct inquiry dialog available on published profiles.')}
            onRequestRfq={() => notify('Preview mode: RFQ dialog available on published profiles.')}
          />
        </div>
      </Modal>
    </div>
  );
};
