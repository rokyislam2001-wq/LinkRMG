import React from 'react';
import {
  BookOpen,
  FileBadge2,
  FileCheck2,
  FileText,
  Film,
  Flame,
  FolderLock,
  Images,
  Leaf,
  Lock,
  Ship,
} from 'lucide-react';
import {
  DocumentVaultKey,
  SupplierDocumentsGallery,
  UploadedAsset,
} from '../../../types/supplierRegistration';
import { FileDropzone } from '../FileDropzone';

interface DocumentVaultSpec {
  key: DocumentVaultKey;
  title: string;
  subtitle: string;
  requiredBadge?: string;
  icon: React.ComponentType<{ className?: string }>;
  accept: string;
  maxSizeMB: number;
  multiple?: boolean;
}

const LEGAL_VAULT_SPECS: DocumentVaultSpec[] = [
  {
    key: 'tradeLicense',
    title: 'Trade License',
    subtitle: 'Latest renewed City Corp / Pourashava / Union license (PDF/Image)',
    requiredBadge: 'Required',
    icon: FileBadge2,
    accept: 'application/pdf,.pdf,image/png,image/jpeg,image/webp',
    maxSizeMB: 10,
  },
  {
    key: 'erc',
    title: 'ERC (Export Registration Certificate)',
    subtitle: 'CCI&E issued valid ERC document',
    requiredBadge: 'Required',
    icon: Ship,
    accept: 'application/pdf,.pdf,image/png,image/jpeg,image/webp',
    maxSizeMB: 10,
  },
  {
    key: 'irc',
    title: 'IRC (if applicable)',
    subtitle: 'Import Registration Certificate for raw material imports',
    requiredBadge: 'Optional',
    icon: FileCheck2,
    accept: 'application/pdf,.pdf,image/png,image/jpeg,image/webp',
    maxSizeMB: 10,
  },
  {
    key: 'fireLicense',
    title: 'Fire License',
    subtitle: 'Bangladesh Fire Service & Civil Defence (FSCD) clearance',
    requiredBadge: 'Required',
    icon: Flame,
    accept: 'application/pdf,.pdf,image/png,image/jpeg,image/webp',
    maxSizeMB: 10,
  },
  {
    key: 'environmentClearance',
    title: 'Environment Clearance',
    subtitle: 'Department of Environment (DoE) ECC certificate',
    requiredBadge: 'Required',
    icon: Leaf,
    accept: 'application/pdf,.pdf,image/png,image/jpeg,image/webp',
    maxSizeMB: 10,
  },
  {
    key: 'companyProfilePdf',
    title: 'Company Profile PDF',
    subtitle: 'Corporate deck, capability brochure & buyer references',
    requiredBadge: 'Recommended',
    icon: FileText,
    accept: 'application/pdf,.pdf',
    maxSizeMB: 15,
  },
  {
    key: 'productCatalog',
    title: 'Product Catalog',
    subtitle: 'Lookbook, fabric swatch book, or line sheets (PDF/Images)',
    requiredBadge: 'Recommended',
    icon: BookOpen,
    accept: 'application/pdf,.pdf,image/png,image/jpeg,image/webp',
    maxSizeMB: 15,
    multiple: true,
  },
];

interface StepDocumentsGalleryProps {
  data: SupplierDocumentsGallery;
  onChange: (patch: Partial<SupplierDocumentsGallery>) => void;
  onPreview: (asset: UploadedAsset) => void;
  onNotify: (msg: string, variant?: 'success' | 'error' | 'info') => void;
}

export const StepDocumentsGallery: React.FC<StepDocumentsGalleryProps> = ({
  data,
  onChange,
  onPreview,
  onNotify,
}) => {
  return (
    <div className="space-y-8 animate-wizard-step">
      {/* Header */}
      <div className="flex items-start gap-3.5 pb-5 border-b border-gray-100">
        <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
          <FolderLock className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">
            Documents &amp; Factory Gallery
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Upload statutory licenses securely for LinkRMG compliance review, and build a compelling visual gallery for international buyers.
          </p>
        </div>
      </div>

      {/* Privacy Notice */}
      <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-start gap-3 text-xs text-emerald-950">
        <Lock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <div>
          <strong className="font-extrabold">Private Compliance Vault</strong> — Legal documents (Trade License, ERC, IRC, Fire License, Environment Clearance) are encrypted in production and visible only to authorized LinkRMG verification admins. Public buyers see only your gallery, catalog, and verified status badges.
        </div>
      </div>

      {/* Legal & Corporate Documents Grid */}
      <div className="space-y-4">
        <h3 className="text-sm font-extrabold text-gray-900 uppercase tracking-wider">
          Legal Licenses, Profile &amp; Catalog
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {LEGAL_VAULT_SPECS.map((spec) => {
            const Icon = spec.icon;
            const currentFiles = data[spec.key];
            return (
              <div
                key={spec.key}
                className="p-4 rounded-2xl border border-gray-200 bg-white shadow-xs space-y-3 hover:border-emerald-300 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-extrabold text-gray-900 truncate">
                        {spec.title}
                      </h4>
                      <p className="text-[11px] text-gray-500 leading-snug">
                        {spec.subtitle}
                      </p>
                    </div>
                  </div>
                  {spec.requiredBadge && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        spec.requiredBadge === 'Required'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {spec.requiredBadge}
                    </span>
                  )}
                </div>

                <FileDropzone
                  compact
                  title={
                    currentFiles.length > 0 && !spec.multiple
                      ? 'Replace document'
                      : `Drop ${spec.title} here`
                  }
                  subtitle={`PDF or Image • Max ${spec.maxSizeMB} MB`}
                  accept={spec.accept}
                  kind="pdf"
                  multiple={spec.multiple}
                  maxSizeMB={spec.maxSizeMB}
                  files={currentFiles}
                  onFilesChange={(next) => onChange({ [spec.key]: next })}
                  onPreview={onPreview}
                  onNotify={onNotify}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Factory Images Gallery */}
      <div className="p-5 sm:p-6 rounded-2xl border border-gray-200 bg-slate-50/70 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <Images className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-gray-900">
                Factory Images Gallery
              </h3>
              <p className="text-[11px] text-gray-500">
                Upload exterior, production lines, QC lab, cutting, and warehouse photos. Click the star icon to choose your cover photo.
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-white border border-gray-200 text-xs font-bold text-gray-700">
            {data.factoryImages.length} / 16 Images
          </span>
        </div>

        <FileDropzone
          multiple
          maxFiles={16}
          maxSizeMB={6}
          title="Drag & drop high-resolution factory images"
          subtitle="PNG, JPG, WEBP • Up to 16 photos • Max 6 MB each"
          accept="image/png,image/jpeg,image/webp"
          kind="image"
          files={data.factoryImages}
          coverImageId={data.coverImageId}
          onSetCover={(id) => {
            onChange({ coverImageId: id });
            onNotify('Cover photo updated!', 'success');
          }}
          onFilesChange={(next) => {
            const keepCover = next.some((i) => i.id === data.coverImageId)
              ? data.coverImageId
              : next[0]?.id;
            onChange({ factoryImages: next, coverImageId: keepCover });
          }}
          onPreview={onPreview}
          onNotify={onNotify}
        />
      </div>

      {/* Production Videos */}
      <div className="p-5 sm:p-6 rounded-2xl border border-gray-200 bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rmg-950 text-lime-accent flex items-center justify-center">
              <Film className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-gray-900">
                Production Videos
              </h3>
              <p className="text-[11px] text-gray-500">
                Upload factory tour clips or production line reels (MP4, WEBM, MOV).
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-gray-100 text-xs font-semibold text-gray-700">
            {data.productionVideos.length} / 4 Videos
          </span>
        </div>

        <FileDropzone
          multiple
          maxFiles={4}
          maxSizeMB={40}
          title="Drag & drop production walkthrough videos"
          subtitle="MP4, WEBM, MOV • Up to 4 videos • Max 40 MB each"
          accept="video/mp4,video/webm,video/quicktime"
          kind="video"
          files={data.productionVideos}
          onFilesChange={(next) => onChange({ productionVideos: next })}
          onPreview={onPreview}
          onNotify={onNotify}
        />
      </div>
    </div>
  );
};
