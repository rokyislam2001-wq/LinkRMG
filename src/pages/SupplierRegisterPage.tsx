import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  Cpu,
  Eye,
  FolderLock,
  Gauge,
  LayoutDashboard,
  Lock,
  MapPin,
  Menu,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { SupplierCategory } from '../types';
import {
  SupplierRegistrationData,
  UploadedAsset,
} from '../types/supplierRegistration';
import {
  calculateSupplierCompletion,
  createEmptySupplierRegistration,
  createSampleSupplierRegistration,
  getSupplierStepCompletion,
} from '../lib/supplierRegistrationConstants';
import { SupplierRegistrationService } from '../lib/supplierRegistrationService';
import {
  SupplierWizardSidebar,
  WizardStepMeta,
} from '../components/supplier-wizard/SupplierWizardSidebar';
import {
  StepCompanyInfo,
  StepFactoryLocation,
} from '../components/supplier-wizard/steps/StepCompanyLocation';
import {
  StepBusinessProducts,
  StepProductionCapacity,
} from '../components/supplier-wizard/steps/StepBusinessCapacity';
import { StepMachinery } from '../components/supplier-wizard/steps/StepMachinery';
import { StepCertifications } from '../components/supplier-wizard/steps/StepCertifications';
import { StepFacilities } from '../components/supplier-wizard/steps/StepFacilities';
import { StepManagement } from '../components/supplier-wizard/steps/StepManagement';
import { StepDocumentsGallery } from '../components/supplier-wizard/steps/StepDocumentsGallery';
import { SupplierProfilePreview } from '../components/supplier-wizard/SupplierProfilePreview';
import { SupplierStatusBanner } from '../components/supplier-wizard/SupplierStatusBanner';
import { AssetPreviewModal } from '../components/supplier-wizard/AssetPreviewModal';
import { ToastItem, ToastStack } from '../components/supplier-wizard/ToastNotifications';

const WIZARD_STEPS: WizardStepMeta[] = [
  { id: 1, title: 'Company Info', shortTitle: 'Company', subtitle: 'Identity, TIN, BIN & contact', icon: Building2 },
  { id: 2, title: 'Factory Location', shortTitle: 'Location', subtitle: 'Division, district & map', icon: MapPin },
  { id: 3, title: 'Business & Products', shortTitle: 'Products', subtitle: 'Categories, MOQ & OEM/ODM', icon: Briefcase },
  { id: 4, title: 'Production Capacity', shortTitle: 'Capacity', subtitle: 'Output, lines & workforce', icon: Gauge },
  { id: 5, title: 'Machinery', shortTitle: 'Machinery', subtitle: 'Equipment table & photos', icon: Cpu },
  { id: 6, title: 'Certifications', shortTitle: 'Certs', subtitle: 'Compliance & audit cards', icon: Award },
  { id: 7, title: 'Factory Facilities', shortTitle: 'Facilities', subtitle: 'ETP, fire safety & welfare', icon: Warehouse },
  { id: 8, title: 'Management Info', shortTitle: 'Management', subtitle: 'Key executive contacts', icon: Users },
  { id: 9, title: 'Documents & Gallery', shortTitle: 'Documents', subtitle: 'Licenses, video & catalog', icon: FolderLock },
];

function mapToDirectoryCategory(businessType: string, categories: string[]): SupplierCategory {
  const joined = `${businessType} ${categories.join(' ')}`.toLowerCase();
  if (joined.includes('accessor') || joined.includes('button') || joined.includes('zipper')) {
    return 'Buttons & Zippers (Accessories)';
  }
  if (joined.includes('packag') || joined.includes('carton')) return 'Packaging Materials';
  if (joined.includes('machin')) return 'Sewing & Industrial Machinery';
  if (joined.includes('dye') || joined.includes('wash') || joined.includes('print')) {
    return 'Dyeing, Washing & Printing';
  }
  if (joined.includes('test') || joined.includes('lab')) return 'Testing Laboratories';
  if (joined.includes('consult') || joined.includes('compliance')) {
    return 'Compliance & Consulting Services';
  }
  return 'Fabric & Yarn';
}

export const SupplierRegisterPage: React.FC = () => {
  const { id: routeId } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { addSupplier } = useData();

  const ownerId = currentUser?.id || 'guest-supplier';

  const [formData, setFormData] = useState<SupplierRegistrationData>(() => {
    if (routeId) {
      const existing = SupplierRegistrationService.getById(routeId);
      if (existing) return existing;
    }
    const saved = SupplierRegistrationService.getByOwnerId(ownerId);
    if (saved) return saved;
    return createEmptySupplierRegistration(
      ownerId,
      currentUser?.email || '',
      currentUser?.phone || ''
    );
  });

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [stepErrors, setStepErrors] = useState<Record<string, string>>({});
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [previewAsset, setPreviewAsset] = useState<UploadedAsset | null>(null);
  const [isProfilePreviewOpen, setIsProfilePreviewOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isSubmittedView, setIsSubmittedView] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [autoSaveLabel, setAutoSaveLabel] = useState('Auto-save enabled');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [agreedDeclaration, setAgreedDeclaration] = useState(false);

  const hasEditedRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = (message: string, variant: 'success' | 'error' | 'info' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const breakdown = useMemo(() => getSupplierStepCompletion(formData), [formData]);
  const completionPct = useMemo(() => calculateSupplierCompletion(formData), [formData]);

  // Auto-save debounced to localStorage (swap inside service for backend PUT /draft)
  useEffect(() => {
    if (!hasEditedRef.current) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

    setAutoSaveLabel('Saving changes...');
    saveTimerRef.current = setTimeout(() => {
      SupplierRegistrationService.saveDraft(formData);
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setAutoSaveLabel(`Auto-saved ${timeStr}`);
    }, 900);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [formData]);

  const mutateForm = (updater: (prev: SupplierRegistrationData) => SupplierRegistrationData) => {
    hasEditedRef.current = true;
    setStepErrors({});
    setFormData((prev) => {
      const next = updater(prev);
      return {
        ...next,
        completionPercentage: calculateSupplierCompletion(next),
        lastSavedAt: new Date().toISOString(),
      };
    });
  };

  const validateStep = (step: number): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (step === 1) {
      const c = formData.companyInfo;
      if (!c.companyName.trim()) errs.companyName = 'Company Name is required.';
      if (!c.factoryName.trim()) errs.factoryName = 'Factory Name is required.';
      if (!c.establishedYear) errs.establishedYear = 'Select established year.';
      if (!c.businessType) errs.businessType = 'Select business type.';
      if (!c.ownershipType) errs.ownershipType = 'Select ownership type.';
      if (!c.tradeLicenseNumber.trim()) errs.tradeLicenseNumber = 'Trade License Number is required.';
      if (!c.tinNumber.trim()) errs.tinNumber = 'TIN Number is required.';
      if (!c.binNumber.trim()) errs.binNumber = 'BIN Number is required.';
      if (!c.officialEmail.trim() || !c.officialEmail.includes('@')) {
        errs.officialEmail = 'Enter a valid official email address.';
      }
      if (!c.contactNumber.trim()) errs.contactNumber = 'Contact Number is required.';
    } else if (step === 2) {
      const l = formData.locationInfo;
      if (!l.division) errs.division = 'Select division.';
      if (!l.district) errs.district = 'Select district.';
      if (!l.upazila) errs.upazila = 'Select upazila.';
      if (!l.factoryAddress.trim()) errs.factoryAddress = 'Factory Address is required.';
      if (!l.postalCode.trim()) errs.postalCode = 'Postal Code is required.';
    } else if (step === 3) {
      const b = formData.businessDetails;
      if (b.factoryCategories.length === 0) {
        errs.factoryCategories = 'Select at least one factory category.';
      }
      if (b.productDetails.trim().length < 15) {
        errs.productDetails = 'Add a short product description (minimum 15 characters).';
      }
      if (b.exportMarkets.length === 0) {
        errs.exportMarkets = 'Select at least one export market.';
      }
      if (!b.moq || Number(b.moq) <= 0) {
        errs.moq = 'Enter a valid positive MOQ.';
      }
    } else if (step === 4) {
      const p = formData.productionCapacity;
      if (!p.monthlyCapacity || Number(p.monthlyCapacity) <= 0) {
        errs.monthlyCapacity = 'Enter monthly production capacity.';
      }
      if (!p.numberOfLines || Number(p.numberOfLines) <= 0) {
        errs.numberOfLines = 'Enter number of production lines.';
      }
      if (!p.totalEmployees || Number(p.totalEmployees) <= 0) {
        errs.totalEmployees = 'Enter total employee count.';
      }
    }
    return errs;
  };

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const handleNext = () => {
    const errs = validateStep(currentStep);
    if (Object.keys(errs).length > 0) {
      setStepErrors(errs);
      notify('Please complete the highlighted required fields before continuing.', 'error');
      return;
    }
    setStepErrors({});
    if (currentStep < WIZARD_STEPS.length) {
      setCurrentStep((prev) => prev + 1);
      scrollTop();
    } else {
      setIsReviewModalOpen(true);
    }
  };

  const handlePrev = () => {
    setStepErrors({});
    setCurrentStep((prev) => Math.max(1, prev - 1));
    scrollTop();
  };

  const handleSaveDraft = () => {
    const saved = SupplierRegistrationService.saveDraft({
      ...formData,
      adminStatus: formData.adminStatus === 'Verified' ? 'Verified' : 'Incomplete',
    });
    setFormData(saved);
    SupplierRegistrationService.upsert(saved);
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setAutoSaveLabel(`Draft saved ${timeStr}`);
    notify('Draft saved successfully! You can safely resume anytime.', 'success');
  };

  const handleLoadSample = () => {
    const sample = createSampleSupplierRegistration(ownerId);
    sample.id = formData.id;
    hasEditedRef.current = true;
    setFormData(sample);
    SupplierRegistrationService.saveDraft(sample);
    setStepErrors({});
    notify('Loaded realistic Emerald Crest Apparels sample data! All certificates stay Pending Review.', 'success');
  };

  const handleResetDraft = () => {
    if (!window.confirm('Clear all entered fields and start a fresh supplier registration?')) return;
    SupplierRegistrationService.clearDraft(ownerId);
    const empty = createEmptySupplierRegistration(
      ownerId,
      currentUser?.email || '',
      currentUser?.phone || ''
    );
    hasEditedRef.current = false;
    setFormData(empty);
    setStepErrors({});
    setCurrentStep(1);
    setAutoSaveLabel('Auto-save enabled');
    notify('Draft cleared.', 'info');
  };

  const handleFinalSubmit = async () => {
    // Validate required core steps (1–4)
    for (let s = 1; s <= 4; s += 1) {
      const errs = validateStep(s);
      if (Object.keys(errs).length > 0) {
        setIsReviewModalOpen(false);
        setCurrentStep(s);
        setStepErrors(errs);
        notify(`Please complete required details in Step ${s}: ${WIZARD_STEPS[s - 1].title}.`, 'error');
        scrollTop();
        return;
      }
    }

    if (!agreedDeclaration) {
      notify('Please confirm the accuracy declaration before submitting.', 'error');
      return;
    }

    setIsSubmitting(true);
    await new Promise((r) => setTimeout(r, 650));

    // Sync into LinkRMG's existing Supplier Directory & Admin Queue
    let linkedSupplierId = formData.linkedSupplierId;
    if (!linkedSupplierId) {
      const dirSupplier = addSupplier({
        ownerId,
        companyName: formData.companyInfo.companyName,
        category: mapToDirectoryCategory(
          formData.companyInfo.businessType,
          formData.businessDetails.factoryCategories
        ),
        description: formData.businessDetails.productDetails,
        address: formData.locationInfo.factoryAddress,
        district: formData.locationInfo.district || 'Dhaka',
        // STRICT: Always submitted as pending until authorized LinkRMG Admin approves
        verificationStatus: 'pending',
        contactEmail: formData.companyInfo.officialEmail,
        contactPhone: formData.companyInfo.contactNumber,
        logoUrl: formData.companyInfo.logo?.url,
        coverImage:
          formData.documentsGallery.factoryImages.find(
            (i) => i.id === formData.documentsGallery.coverImageId
          )?.url || formData.documentsGallery.factoryImages[0]?.url,
        products: formData.businessDetails.productLines.map((pl) => ({
          id: pl.id,
          supplierId: '',
          productName: pl.name,
          category: mapToDirectoryCategory(
            formData.companyInfo.businessType,
            formData.businessDetails.factoryCategories
          ),
          description: pl.description || pl.category,
          minimumOrderQuantity: Number(formData.businessDetails.moq) || 1000,
          unit: formData.businessDetails.moqUnit,
          leadTime: formData.businessDetails.leadTimeDays || '45-60 days',
        })),
      });
      linkedSupplierId = dirSupplier.id;
    }

    const submitted = SupplierRegistrationService.submitForReview(
      formData,
      currentUser?.fullName || formData.companyInfo.companyName,
      linkedSupplierId
    );

    setFormData(submitted);
    setIsSubmitting(false);
    setIsReviewModalOpen(false);
    setIsSubmittedView(true);
    setAutoSaveLabel('Submitted for Admin Review');
    notify('Supplier registration submitted! Status set to Pending Review.', 'success');
    scrollTop();
  };

  const pendingCertCount = formData.certifications.filter(
    (c) => c.verificationStatus === 'Pending Review'
  ).length;

  const activeStepMeta = WIZARD_STEPS[currentStep - 1];

  // Post-Submission Confirmation Screen
  if (isSubmittedView) {
    return (
      <div className="bg-surface-muted min-h-screen py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-6 animate-wizard-step">
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200 shadow-lg text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-extrabold">
              <Lock className="w-3.5 h-3.5" />
              Status: {formData.adminStatus}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Supplier Registration Submitted!
            </h1>
            <p className="text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed">
              Thank you for registering <strong>{formData.companyInfo.companyName}</strong> on LinkRMG.
              Your profile and <strong>{formData.certifications.length} certification(s)</strong> are now queued for review by an authorized LinkRMG compliance administrator.
              Uploaded certificates never auto-verify and will remain <strong>Pending Review</strong> until approved.
            </p>

            <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/dashboard/supplier"
                className="px-5 py-3 rounded-xl bg-rmg-950 hover:bg-rmg-800 text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm transition-colors"
              >
                <LayoutDashboard className="w-4 h-4 text-lime-accent" />
                <span>Go to Supplier Dashboard</span>
              </Link>
              <button
                type="button"
                onClick={() => setIsProfilePreviewOpen(true)}
                className="px-5 py-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 text-xs font-bold inline-flex items-center gap-2"
              >
                <Eye className="w-4 h-4 text-emerald-700" />
                <span>Preview Supplier Profile</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSubmittedView(false)}
                className="px-4 py-3 rounded-xl text-xs font-semibold text-emerald-800 hover:underline"
              >
                Edit Registration
              </button>
            </div>
          </div>

          <SupplierStatusBanner
            status={formData.adminStatus}
            completionPct={completionPct}
            adminRemarks={formData.adminRemarks}
            reviewedBy={formData.reviewedBy}
            submittedAt={formData.submittedAt}
            pendingCertCount={pendingCertCount}
            onAction={() => navigate('/admin')}
            actionLabel="Admin Verification Center"
          />

          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm">
            <h2 className="text-lg font-extrabold text-gray-900 mb-4">
              Submitted Profile Snapshot
            </h2>
            <SupplierProfilePreview
              data={formData}
              onPreviewAsset={setPreviewAsset}
              showPrivateDocs
            />
          </div>
        </div>

        <AssetPreviewModal asset={previewAsset} onClose={() => setPreviewAsset(null)} />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  return (
    <div className="bg-surface-muted min-h-screen py-6 sm:py-8">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        {/* Top Enterprise Header Bar */}
        <header className="bg-white rounded-3xl p-4 sm:p-6 border border-gray-200 shadow-sm space-y-4">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="lg:hidden p-2.5 rounded-xl bg-rmg-950 text-white shrink-0"
                aria-label="Open registration steps"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="hidden sm:flex w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-600 to-rmg-950 text-lime-accent items-center justify-center shadow-md shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                    LinkRMG Enterprise Onboarding
                  </span>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                    {formData.adminStatus}
                  </span>
                </div>
                <h1 className="text-lg sm:text-2xl font-extrabold text-gray-900 tracking-tight mt-1 truncate">
                  Supplier Registration Portal
                </h1>
                <p className="text-xs text-gray-500">
                  Connecting Bangladesh RMG to the World • Step {currentStep} of {WIZARD_STEPS.length}:{' '}
                  <strong className="text-emerald-800">{activeStepMeta.title}</strong>
                </p>
              </div>
            </div>

            {/* Header Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLoadSample}
                className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sample Data</span>
              </button>

              <button
                type="button"
                onClick={() => setIsProfilePreviewOpen(true)}
                className="px-3.5 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Eye className="w-4 h-4 text-emerald-700" />
                <span>Preview Profile</span>
              </button>

              <button
                type="button"
                onClick={handleSaveDraft}
                className="px-3.5 py-2 rounded-xl border border-emerald-600 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>Save as Draft</span>
              </button>

              <Link
                to="/dashboard/supplier"
                className="px-3 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
              >
                ← Dashboard
              </Link>
            </div>
          </div>

          {/* Multi-Step Horizontal Progress Indicator */}
          <div className="pt-3 border-t border-gray-100 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-gray-500">
              <span>
                Step {currentStep} of {WIZARD_STEPS.length} • {autoSaveLabel}
              </span>
              <span className="text-emerald-700 font-extrabold tabular-nums">
                {completionPct}% Profile Complete
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 transition-all duration-500 ease-out"
                style={{ width: `${Math.max(6, completionPct)}%` }}
              />
            </div>

            {/* Compact Stepper Pills (Mobile/Tablet) */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
              {WIZARD_STEPS.map((s) => {
                const isActive = currentStep === s.id;
                const done = breakdown.find((b) => b.step === s.id)?.isComplete;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setStepErrors({});
                      setCurrentStep(s.id);
                    }}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : done
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {s.id}. {s.shortTitle}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <SupplierWizardSidebar
            steps={WIZARD_STEPS}
            currentStep={currentStep}
            completionPct={completionPct}
            breakdown={breakdown}
            autoSaveLabel={autoSaveLabel}
            adminStatus={formData.adminStatus}
            onSelectStep={(stepId) => {
              setStepErrors({});
              setCurrentStep(stepId);
              scrollTop();
            }}
            onLoadSample={handleLoadSample}
            onResetDraft={handleResetDraft}
            mobileOpen={mobileDrawerOpen}
            onCloseMobile={() => setMobileDrawerOpen(false)}
          />

          {/* Main Step Content Card */}
          <section className="lg:col-span-8 xl:col-span-9 space-y-5">
            {formData.adminStatus !== 'Incomplete' && (
              <SupplierStatusBanner
                status={formData.adminStatus}
                completionPct={completionPct}
                adminRemarks={formData.adminRemarks}
                reviewedBy={formData.reviewedBy}
                submittedAt={formData.submittedAt}
                pendingCertCount={pendingCertCount}
              />
            )}

            <div className="bg-white rounded-3xl p-5 sm:p-8 border border-gray-200 shadow-sm">
              {Object.keys(stepErrors).length > 0 && (
                <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2.5 animate-wizard-step">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-extrabold block mb-0.5">
                      Please resolve the following before proceeding:
                    </strong>
                    <span>{Object.values(stepErrors).join(' ')}</span>
                  </div>
                </div>
              )}

              {currentStep === 1 && (
                <StepCompanyInfo
                  data={formData.companyInfo}
                  onChange={(patch) =>
                    mutateForm((prev) => ({
                      ...prev,
                      companyInfo: { ...prev.companyInfo, ...patch },
                    }))
                  }
                  errors={stepErrors}
                  onPreview={setPreviewAsset}
                  onNotify={notify}
                />
              )}

              {currentStep === 2 && (
                <StepFactoryLocation
                  data={formData.locationInfo}
                  onChange={(patch) =>
                    mutateForm((prev) => ({
                      ...prev,
                      locationInfo: { ...prev.locationInfo, ...patch },
                    }))
                  }
                  errors={stepErrors}
                />
              )}

              {currentStep === 3 && (
                <StepBusinessProducts
                  data={formData.businessDetails}
                  onChange={(patch) =>
                    mutateForm((prev) => ({
                      ...prev,
                      businessDetails: { ...prev.businessDetails, ...patch },
                    }))
                  }
                  errors={stepErrors}
                />
              )}

              {currentStep === 4 && (
                <StepProductionCapacity
                  data={formData.productionCapacity}
                  onChange={(patch) =>
                    mutateForm((prev) => ({
                      ...prev,
                      productionCapacity: { ...prev.productionCapacity, ...patch },
                    }))
                  }
                  errors={stepErrors}
                />
              )}

              {currentStep === 5 && (
                <StepMachinery
                  items={formData.machinery}
                  onChange={(next) =>
                    mutateForm((prev) => ({ ...prev, machinery: next }))
                  }
                  onPreview={setPreviewAsset}
                  onNotify={notify}
                />
              )}

              {currentStep === 6 && (
                <StepCertifications
                  certifications={formData.certifications}
                  onChange={(next) =>
                    mutateForm((prev) => ({ ...prev, certifications: next }))
                  }
                  onPreview={setPreviewAsset}
                  onNotify={notify}
                />
              )}

              {currentStep === 7 && (
                <StepFacilities
                  facilities={formData.facilities}
                  onChange={(next) =>
                    mutateForm((prev) => ({ ...prev, facilities: next }))
                  }
                  onPreview={setPreviewAsset}
                  onNotify={notify}
                />
              )}

              {currentStep === 8 && (
                <StepManagement
                  contacts={formData.management}
                  onChange={(next) =>
                    mutateForm((prev) => ({ ...prev, management: next }))
                  }
                />
              )}

              {currentStep === 9 && (
                <StepDocumentsGallery
                  data={formData.documentsGallery}
                  onChange={(patch) =>
                    mutateForm((prev) => ({
                      ...prev,
                      documentsGallery: { ...prev.documentsGallery, ...patch },
                    }))
                  }
                  onPreview={setPreviewAsset}
                  onNotify={notify}
                />
              )}

              {/* Bottom Navigation Footer */}
              <div className="mt-8 pt-6 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={currentStep === 1}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-gray-700 inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <div className="flex flex-wrap items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    className="px-4 py-2.5 rounded-xl border border-gray-200 bg-surface-muted hover:bg-gray-100 text-xs font-bold text-gray-800 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Save className="w-4 h-4 text-emerald-700" />
                    <span>Save Draft</span>
                  </button>

                  {currentStep < WIZARD_STEPS.length ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all"
                    >
                      <span>Save &amp; Next Step</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsReviewModalOpen(true)}
                      className="px-6 py-2.5 rounded-xl bg-rmg-950 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-md transition-all"
                    >
                      <Send className="w-4 h-4 text-lime-accent" />
                      <span>Final Review &amp; Submit</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Live Supplier Profile Preview Modal */}
      {isProfilePreviewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
          onClick={() => setIsProfilePreviewOpen(false)}
        >
          <div
            className="w-full max-w-6xl bg-surface-muted rounded-3xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[92vh] animate-wizard-step"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-rmg-950 text-white flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold">Supplier Profile Preview</h3>
                <p className="text-[11px] text-emerald-200">
                  Live preview of how international buyers will view your factory profile
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsProfilePreviewOpen(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              <SupplierProfilePreview
                data={formData}
                onPreviewAsset={setPreviewAsset}
                showPrivateDocs
              />
            </div>
          </div>
        </div>
      )}

      {/* Final Review & Submit Modal */}
      {isReviewModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
          onClick={() => setIsReviewModalOpen(false)}
        >
          <div
            className="w-full max-w-5xl bg-surface-muted rounded-3xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[92vh] animate-wizard-step"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-gradient-to-r from-rmg-950 to-emerald-800 text-white flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold">Final Review &amp; Submission</h3>
                <p className="text-[11px] text-emerald-100">
                  Profile Completion: {completionPct}% • {formData.certifications.length} Certificate(s) queued as Pending Review
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsReviewModalOpen(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              {/* Completion Breakdown */}
              <div className="bg-white p-4 rounded-2xl border border-gray-200 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2">
                {breakdown.map((b) => (
                  <button
                    key={b.step}
                    type="button"
                    onClick={() => {
                      setIsReviewModalOpen(false);
                      setCurrentStep(b.step);
                    }}
                    className={`p-2 rounded-xl border text-center transition-colors ${
                      b.isComplete
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}
                  >
                    <div className="text-[10px] font-bold">Step {b.step}</div>
                    <div className="text-sm font-black tabular-nums">{b.percentage}%</div>
                  </button>
                ))}
              </div>

              <SupplierProfilePreview
                data={formData}
                onPreviewAsset={setPreviewAsset}
                showPrivateDocs
              />

              {/* Verification Policy Confirmation */}
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                <div className="flex items-start gap-2.5 text-xs text-amber-950">
                  <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>Important Verification Notice:</strong> Upon submission, your supplier status will be set to <strong>Pending Review</strong>. All uploaded certificates remain unverified until an authorized LinkRMG compliance administrator reviews and approves them.
                  </p>
                </div>

                <label className="flex items-start gap-2.5 text-xs font-semibold text-gray-800 cursor-pointer select-none pt-1">
                  <input
                    type="checkbox"
                    checked={agreedDeclaration}
                    onChange={(e) => setAgreedDeclaration(e.target.checked)}
                    className="mt-0.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>
                    I declare that all company information, production capacity figures, machinery records, certificates, and uploaded legal documents are authentic and authorized for LinkRMG compliance review.
                  </span>
                </label>
              </div>
            </div>

            <div className="px-6 py-4 bg-white border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsReviewModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50"
              >
                Back to Edit
              </button>

              <button
                type="button"
                disabled={isSubmitting || !agreedDeclaration}
                onClick={handleFinalSubmit}
                className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-md transition-all"
              >
                <Send className="w-4 h-4" />
                <span>
                  {isSubmitting ? 'Submitting to LinkRMG...' : 'Submit for Admin Verification'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      <AssetPreviewModal asset={previewAsset} onClose={() => setPreviewAsset(null)} />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
