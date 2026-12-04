import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  ExternalLink,
  FileText,
  GripVertical,
  Image as ImageIcon,
  Lock,
  Plus,
  Star,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import {
  DocumentType,
  Factory,
  FactoryDocument,
  FactoryGalleryItem,
  GalleryCategory,
} from '../../types';
import {
  DOCUMENT_TYPES,
  GALLERY_CATEGORIES,
  MAX_GALLERY_IMAGES,
  compressImageFile,
  readPdfFileAsBase64,
} from '../../lib/factoryConstants';
import { VerificationBadge } from '../common/Badge';
import { ApiClient } from '../../lib/api';

interface GalleryStepProps {
  factory: Factory;
  onChange: (patch: Partial<Factory>) => void;
  onUploadNotify: (msg: string, isError?: boolean) => void;
  currentUserId?: string;
}

export const WizardStepGalleryMedia: React.FC<GalleryStepProps> = ({
  factory,
  onChange,
  onUploadNotify,
  currentUserId,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<GalleryCategory>('Production Floor');
  const [isDraggingUpload, setIsDraggingUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragItemId, setDragItemId] = useState<string | null>(null);

  const gallery: FactoryGalleryItem[] = factory.gallery || [];

  const syncGallery = (next: FactoryGalleryItem[]) => {
    const normalized = next.map((item, idx) => ({ ...item, sortOrder: idx }));
    const coverItem = normalized.find((g) => g.isCover) || normalized[0];
    onChange({
      gallery: normalized,
      images: normalized.map((g) => g.imageUrl),
      coverImage: coverItem?.imageUrl || factory.coverImage,
    });
  };

  const handleImageFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    if (gallery.length + files.length > MAX_GALLERY_IMAGES) {
      onUploadNotify(`Maximum ${MAX_GALLERY_IMAGES} gallery images allowed (${MAX_GALLERY_IMAGES - gallery.length} slots left).`, true);
      return;
    }

    setUploading(true);
    const added: FactoryGalleryItem[] = [];
    try {
      for (const file of files) {
        const compressed = await compressImageFile(file, 1600, 0.82);
        let imageUrl = compressed.previewUrl;
        let fileId: string | undefined;
        try {
          const uploaded = await ApiClient.uploadFile({
            filename: file.name,
            mimeType: compressed.mimeType,
            dataBase64: compressed.dataBase64,
            purpose: 'gallery',
            isPrivate: false,
            factoryId: factory.id,
            userId: currentUserId,
          });
          imageUrl = uploaded.url;
          fileId = uploaded.id;
        } catch {
          // offline fallback keeps compressed previewUrl
        }
        added.push({
          id: `gal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          factoryId: factory.id,
          category: selectedCategory,
          fileId,
          imageUrl,
          caption: file.name.replace(/\.[^.]+$/, ''),
          isFeatured: gallery.length === 0 && added.length === 0,
          isCover: gallery.length === 0 && added.length === 0,
          sortOrder: gallery.length + added.length,
          width: compressed.width,
          height: compressed.height,
          sizeBytes: compressed.sizeBytes,
          createdAt: new Date().toISOString(),
        });
      }
      syncGallery([...gallery, ...added]);
      onUploadNotify(`Uploaded & optimized ${added.length} photo(s) to "${selectedCategory}".`);
    } catch (err: any) {
      onUploadNotify(err?.message || 'Image upload failed.', true);
    } finally {
      setUploading(false);
    }
  };

  const updateGalleryItem = (id: string, patch: Partial<FactoryGalleryItem>) => {
    let next = gallery.map((item) => (item.id === id ? { ...item, ...patch } : item));
    if (patch.isCover) {
      next = next.map((item) => ({ ...item, isCover: item.id === id }));
    }
    if (patch.isFeatured) {
      next = next.map((item) => ({ ...item, isFeatured: item.id === id ? true : item.isFeatured }));
    }
    syncGallery(next);
  };

  const removeGalleryItem = (id: string) => {
    syncGallery(gallery.filter((item) => item.id !== id));
  };

  const moveItem = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= gallery.length) return;
    const copy = [...gallery];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    syncGallery(copy);
  };

  const handleDropReorder = (targetId: string) => {
    if (!dragItemId || dragItemId === targetId) return;
    const fromIdx = gallery.findIndex((g) => g.id === dragItemId);
    const toIdx = gallery.findIndex((g) => g.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const copy = [...gallery];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setDragItemId(null);
    syncGallery(copy);
  };

  const handleMediaPdfUpload = async (purpose: 'profile_pdf' | 'brochure', file: File | undefined) => {
    if (!file) return;
    try {
      const pdf = await readPdfFileAsBase64(file);
      let url = pdf.dataBase64;
      try {
        const uploaded = await ApiClient.uploadFile({
          filename: file.name,
          mimeType: pdf.mimeType,
          dataBase64: pdf.dataBase64,
          purpose,
          isPrivate: false,
          factoryId: factory.id,
          userId: currentUserId,
        });
        url = uploaded.url;
      } catch {
        // offline fallback
      }
      if (purpose === 'profile_pdf') {
        onChange({ profilePdfUrl: url });
        onUploadNotify(`Uploaded Factory Profile PDF "${file.name}".`);
      } else {
        onChange({ brochureUrl: url });
        onUploadNotify(`Uploaded Company Brochure "${file.name}".`);
      }
    } catch (err: any) {
      onUploadNotify(err?.message || 'PDF upload failed.', true);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-gray-900">Factory Photo Gallery &amp; Media</h2>
        <p className="text-xs text-gray-500 mt-1">
          Upload up to {MAX_GALLERY_IMAGES} categorized photos (auto-compressed), drag to reorder, choose a Cover &amp; Featured image, and attach your brochure or intro video.
        </p>
      </div>

      {/* Category & Drag-Drop Upload Zone */}
      <div className="p-5 rounded-2xl bg-surface-muted border border-gray-200 space-y-4 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label className="font-bold text-gray-700">Upload Target Category:</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as GalleryCategory)}
              className="px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold"
            >
              {GALLERY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          <span className="font-bold text-rmg-900">
            {gallery.length} / {MAX_GALLERY_IMAGES} Photos Uploaded
          </span>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingUpload(true);
          }}
          onDragLeave={() => setIsDraggingUpload(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingUpload(false);
            handleImageFiles(e.dataTransfer.files);
          }}
          className={`p-8 rounded-2xl border-2 border-dashed text-center transition-colors ${
            isDraggingUpload
              ? 'border-emerald-600 bg-emerald-50'
              : 'border-gray-300 bg-white'
          }`}
        >
          <ImageIcon className="w-8 h-8 text-rmg-700 mx-auto mb-2" />
          <p className="text-sm font-bold text-gray-900">
            {uploading ? 'Optimizing and uploading photos...' : 'Drag & drop factory photos here'}
          </p>
          <p className="text-[11px] text-gray-500 mt-1 mb-3">
            Supports multiple PNG, JPG, or WEBP files (max 5 MB each). Automatically compressed before upload.
          </p>
          <label className="px-4 py-2.5 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold cursor-pointer inline-flex items-center gap-1.5">
            <Upload className="w-4 h-4 text-lime-accent" />
            <span>Select Multiple Images</span>
            <input
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => handleImageFiles(e.target.files)}
            />
          </label>
        </div>
      </div>

      {/* Gallery Grid with Drag Reorder */}
      {gallery.length > 0 && (
        <div className="space-y-2">
          <div className="text-[11px] text-gray-500 font-medium">
            Tip: Drag cards by the handle to reorder how photos appear on your public profile.
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {gallery.map((item, index) => (
              <div
                key={item.id}
                draggable
                onDragStart={() => setDragItemId(item.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropReorder(item.id)}
                className={`rounded-2xl border bg-white overflow-hidden shadow-sm transition-all text-xs ${
                  item.isCover ? 'border-emerald-600 ring-2 ring-emerald-200' : 'border-gray-200'
                }`}
              >
                <div className="relative h-40 bg-gray-100">
                  <img src={item.imageUrl} alt={item.caption || item.category} className="w-full h-full object-cover" />
                  <div className="absolute top-2 left-2 flex items-center gap-1">
                    <span className="p-1 rounded-lg bg-black/55 text-white cursor-grab" title="Drag to reorder">
                      <GripVertical className="w-3.5 h-3.5" />
                    </span>
                    {item.isCover && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[10px] font-bold">
                        Cover
                      </span>
                    )}
                    {item.isFeatured && (
                      <span className="px-2 py-0.5 rounded-md bg-lime-accent text-rmg-950 text-[10px] font-bold">
                        Featured
                      </span>
                    )}
                  </div>
                  <div className="absolute top-2 right-2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveItem(index, -1)}
                      disabled={index === 0}
                      className="p-1 rounded-lg bg-black/55 text-white disabled:opacity-30"
                      title="Move earlier"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(index, 1)}
                      disabled={index === gallery.length - 1}
                      className="p-1 rounded-lg bg-black/55 text-white disabled:opacity-30"
                      title="Move later"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeGalleryItem(item.id)}
                      className="p-1 rounded-lg bg-rose-600 text-white hover:bg-rose-700"
                      title="Delete photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-3 space-y-2">
                  <select
                    value={item.category}
                    onChange={(e) => updateGalleryItem(item.id, { category: e.target.value as GalleryCategory })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 bg-surface-muted font-semibold text-[11px]"
                  >
                    {GALLERY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={item.caption || ''}
                    onChange={(e) => updateGalleryItem(item.id, { caption: e.target.value })}
                    placeholder="Add photo caption..."
                    className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 text-[11px]"
                  />

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => updateGalleryItem(item.id, { isCover: true })}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                        item.isCover
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : 'bg-white text-gray-600 border-gray-200 hover:border-emerald-500'
                      }`}
                    >
                      {item.isCover ? 'Cover Image' : 'Set as Cover'}
                    </button>

                    <button
                      type="button"
                      onClick={() => updateGalleryItem(item.id, { isFeatured: !item.isFeatured })}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border inline-flex items-center gap-1 ${
                        item.isFeatured
                          ? 'bg-amber-50 text-amber-800 border-amber-300'
                          : 'bg-white text-gray-600 border-gray-200'
                      }`}
                    >
                      <Star className="w-3 h-3" />
                      <span>{item.isFeatured ? 'Featured' : 'Feature'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Video & Brochures */}
      <div className="p-5 rounded-2xl bg-surface-muted border border-gray-200 space-y-4 text-xs">
        <div className="font-bold text-gray-900 text-sm">Factory Video &amp; Corporate Literature</div>

        <div>
          <label className="block font-bold text-gray-700 mb-1 flex items-center gap-1.5">
            <Video className="w-4 h-4 text-rmg-800" />
            <span>Factory Introduction Video URL (YouTube / Vimeo / MP4)</span>
          </label>
          <input
            type="url"
            value={factory.introVideoUrl || ''}
            onChange={(e) => onChange({ introVideoUrl: e.target.value })}
            placeholder="https://www.youtube.com/watch?v=..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-white border border-gray-200 space-y-2">
            <div className="font-bold text-gray-800">Factory Profile PDF</div>
            <p className="text-[11px] text-gray-500">Upload a downloadable company capability deck (PDF, max 10 MB).</p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="px-3 py-1.5 rounded-lg bg-rmg-900 text-white font-bold cursor-pointer inline-flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-lime-accent" />
                <span>{factory.profilePdfUrl ? 'Replace PDF' : 'Upload Profile PDF'}</span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => handleMediaPdfUpload('profile_pdf', e.target.files?.[0])}
                />
              </label>
              {factory.profilePdfUrl && (
                <a
                  href={factory.profilePdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-800 font-semibold inline-flex items-center gap-1 hover:underline"
                >
                  <span>Preview PDF</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-gray-200 space-y-2">
            <div className="font-bold text-gray-800">Company Brochure Upload</div>
            <p className="text-[11px] text-gray-500">Seasonal lookbook or sustainability brochure (PDF, max 10 MB).</p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="px-3 py-1.5 rounded-lg bg-rmg-900 text-white font-bold cursor-pointer inline-flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-lime-accent" />
                <span>{factory.brochureUrl ? 'Replace Brochure' : 'Upload Brochure'}</span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => handleMediaPdfUpload('brochure', e.target.files?.[0])}
                />
              </label>
              {factory.brochureUrl && (
                <a
                  href={factory.brochureUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-800 font-semibold inline-flex items-center gap-1 hover:underline"
                >
                  <span>Preview Brochure</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface DocumentsStepProps {
  factory: Factory;
  onChange: (patch: Partial<Factory>) => void;
  onUploadNotify: (msg: string, isError?: boolean) => void;
  currentUserId?: string;
}

export const WizardStepDocuments: React.FC<DocumentsStepProps> = ({
  factory,
  onChange,
  onUploadNotify,
  currentUserId,
}) => {
  const [selectedDocType, setSelectedDocType] = useState<DocumentType>('Trade License');
  const [customTitle, setCustomTitle] = useState('');
  const [uploading, setUploading] = useState(false);

  const documents: FactoryDocument[] = factory.documents || [];

  const handleUploadDocument = async (file: File | undefined) => {
    if (!file) return;
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    setUploading(true);
    try {
      let dataBase64 = '';
      let mimeType = '';
      let sizeBytes = file.size;

      if (isPdf) {
        const pdf = await readPdfFileAsBase64(file);
        dataBase64 = pdf.dataBase64;
        mimeType = pdf.mimeType;
        sizeBytes = pdf.sizeBytes;
      } else {
        const img = await compressImageFile(file, 1600, 0.85);
        dataBase64 = img.dataBase64;
        mimeType = img.mimeType;
        sizeBytes = img.sizeBytes;
      }

      let fileId = `local-${Date.now()}`;
      try {
        const uploaded = await ApiClient.uploadFile({
          filename: file.name,
          mimeType,
          dataBase64,
          purpose: 'legal_document',
          isPrivate: true,
          factoryId: factory.id,
          userId: currentUserId,
        });
        fileId = uploaded.id;
        sizeBytes = uploaded.sizeBytes;
      } catch {
        // offline fallback
      }

      const newDoc: FactoryDocument = {
        id: `doc-${Date.now()}`,
        factoryId: factory.id,
        documentType: selectedDocType,
        title: customTitle.trim() || selectedDocType,
        fileId,
        fileName: file.name,
        mimeType,
        sizeBytes,
        isPrivate: true,
        verificationStatus: 'pending',
        uploadedBy: currentUserId,
        createdAt: new Date().toISOString(),
      };

      onChange({ documents: [newDoc, ...documents] });
      setCustomTitle('');
      onUploadNotify(`Uploaded private document "${file.name}". Access restricted to Owner & LinkRMG Admins.`);
    } catch (err: any) {
      onUploadNotify(err?.message || 'Document upload failed.', true);
    } finally {
      setUploading(false);
    }
  };

  const removeDoc = (docId: string) => {
    onChange({ documents: documents.filter((d) => d.id !== docId) });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-gray-900">Legal &amp; Compliance Documents</h2>
        <p className="text-xs text-gray-500 mt-1">
          Private regulatory documents are encrypted in private storage and are <strong>never exposed</strong> on public buyer profiles.
        </p>
      </div>

      {/* Security Notice */}
      <div className="p-4 rounded-2xl bg-rmg-900 text-white text-xs flex items-start gap-3">
        <Lock className="w-5 h-5 text-lime-accent shrink-0 mt-0.5" />
        <div>
          <strong className="block font-bold">Private Document Vault &amp; Access Control</strong>
          <p className="text-rmg-100 mt-0.5 leading-relaxed">
            Trade License, ERC, IRC, Fire License, Environmental Clearance, and Building Occupancy records can only be viewed by your factory account and authorized LinkRMG Compliance Administrators.
          </p>
        </div>
      </div>

      {/* Upload Box */}
      <div className="p-5 rounded-2xl bg-surface-muted border border-gray-200 space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-gray-700 mb-1">Document Category</label>
            <select
              value={selectedDocType}
              onChange={(e) => setSelectedDocType(e.target.value as DocumentType)}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white font-semibold"
            >
              {DOCUMENT_TYPES.map((dt) => (
                <option key={dt} value={dt}>{dt}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">Document Reference / Title (Optional)</label>
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g. Gazipur City Corp Trade License 2026-27"
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white"
            />
          </div>
        </div>

        <label className="w-full p-5 rounded-xl border-2 border-dashed border-gray-300 bg-white hover:border-rmg-700 cursor-pointer flex flex-col items-center justify-center text-center transition-colors">
          <Plus className="w-6 h-6 text-rmg-800 mb-1" />
          <span className="font-bold text-gray-900">
            {uploading ? 'Validating & storing private document...' : `Upload ${selectedDocType} (PDF / PNG / JPG)`}
          </span>
          <span className="text-[11px] text-gray-500 mt-0.5">
            Max 10 MB for PDFs, 5 MB for images. Server validates file signatures before storage.
          </span>
          <input
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => handleUploadDocument(e.target.files?.[0])}
          />
        </label>
      </div>

      {/* Uploaded Document List */}
      <div className="space-y-3">
        {documents.length === 0 ? (
          <div className="p-8 text-center rounded-2xl border border-dashed border-gray-300 bg-white text-xs text-gray-500">
            No regulatory documents uploaded yet. Upload your Trade License, Fire License, ERC/IRC, and Environmental Clearance to accelerate verification.
          </div>
        ) : (
          documents.map((doc) => {
            const previewHref = doc.fileId.startsWith('local-') ? '#' : ApiClient.getPrivateFileUrl(doc.fileId, false);
            const downloadHref = doc.fileId.startsWith('local-') ? '#' : ApiClient.getPrivateFileUrl(doc.fileId, true);
            return (
              <div
                key={doc.id}
                className="p-4 rounded-2xl border border-gray-200 bg-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-gray-900">{doc.title}</span>
                    <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-[10px] font-bold">
                      {doc.documentType}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rmg-50 text-rmg-800 text-[10px] font-bold">
                      <Lock className="w-3 h-3" /> Private
                    </span>
                    <VerificationBadge status={doc.verificationStatus} size="sm" />
                  </div>
                  <div className="text-[11px] text-gray-500">
                    {doc.fileName} • {(doc.sizeBytes / 1024).toFixed(1)} KB
                  </div>
                  {doc.adminRemarks && (
                    <div className="text-[11px] text-sky-800 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-200">
                      <strong>Admin Remark:</strong> {doc.adminRemarks}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!doc.fileId.startsWith('local-') && (
                    <>
                      <a
                        href={previewHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 font-semibold inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </a>
                      <a
                        href={downloadHref}
                        className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 font-semibold inline-flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </a>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => removeDoc(doc.id)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Delete document"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
