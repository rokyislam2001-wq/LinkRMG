import React, { useEffect } from 'react';
import { Download, ExternalLink, FileText, X } from 'lucide-react';
import { UploadedAsset } from '../../types/supplierRegistration';
import { formatBytes } from '../../lib/supplierRegistrationConstants';

interface AssetPreviewModalProps {
  asset: UploadedAsset | null;
  onClose: () => void;
}

export const AssetPreviewModal: React.FC<AssetPreviewModalProps> = ({ asset, onClose }) => {
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (asset) {
      document.addEventListener('keydown', onEsc);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', onEsc);
      document.body.style.overflow = '';
    };
  }, [asset, onClose]);

  if (!asset) return null;

  const isPdf = asset.kind === 'pdf' || asset.mimeType === 'application/pdf';
  const isImage = asset.kind === 'image' || asset.mimeType.startsWith('image/');
  const isVideo = asset.kind === 'video' || asset.mimeType.startsWith('video/');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-wizard-step"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-rmg-950 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold truncate">{asset.name}</h3>
              <p className="text-[11px] text-emerald-200/80">
                {asset.mimeType || 'File'} • {formatBytes(asset.sizeBytes)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {asset.url && (
              <>
                <a
                  href={asset.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Open</span>
                </a>
                <a
                  href={asset.url}
                  download={asset.name}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-rmg-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Download</span>
                </a>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-white/10 text-emerald-100 transition-colors"
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 bg-slate-100 overflow-auto flex items-center justify-center p-4 min-h-[380px]">
          {!asset.url ? (
            <div className="text-center max-w-md bg-white p-8 rounded-2xl border border-gray-200 shadow-sm space-y-2">
              <FileText className="w-10 h-10 text-emerald-600 mx-auto" />
              <p className="text-sm font-bold text-gray-900">Sample Metadata Document</p>
              <p className="text-xs text-gray-500 leading-relaxed">
                This sample entry demonstrates the uploaded file record. Upload a real PDF or image from your device to view an inline interactive preview here.
              </p>
            </div>
          ) : isPdf ? (
            <iframe
              src={asset.url}
              title={asset.name}
              className="w-full h-[68vh] rounded-xl bg-white border border-gray-200 shadow-inner"
            />
          ) : isImage ? (
            <img
              src={asset.url}
              alt={asset.name}
              className="max-h-[70vh] max-w-full rounded-xl shadow-md object-contain bg-white"
            />
          ) : isVideo ? (
            <video
              src={asset.url}
              controls
              className="max-h-[70vh] max-w-full rounded-xl shadow-md bg-black"
            />
          ) : (
            <div className="text-center bg-white p-8 rounded-2xl border border-gray-200">
              <p className="text-sm font-semibold text-gray-800">Preview not available for this file type.</p>
              <p className="text-xs text-gray-500 mt-1">Use the download button above to open locally.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
