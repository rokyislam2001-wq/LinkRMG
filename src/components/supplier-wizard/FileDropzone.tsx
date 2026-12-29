import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FileText,
  Film,
  Image as ImageIcon,
  Star,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { UploadedAsset, UploadedFileKind } from '../../types/supplierRegistration';
import { formatBytes } from '../../lib/supplierRegistrationConstants';
import { cn } from '../../lib/utils';

interface FileDropzoneProps {
  title: string;
  subtitle?: string;
  accept: string;
  kind: UploadedFileKind;
  multiple?: boolean;
  maxSizeMB?: number;
  maxFiles?: number;
  files: UploadedAsset[];
  onFilesChange: (next: UploadedAsset[]) => void;
  onPreview: (asset: UploadedAsset) => void;
  onNotify?: (message: string, variant?: 'success' | 'error' | 'info') => void;
  coverImageId?: string;
  onSetCover?: (id: string) => void;
  compact?: boolean;
}

function readFileAsDataUrl(
  file: File,
  onProgress: (pct: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = (ev) => {
      if (ev.lengthComputable) {
        onProgress(Math.min(92, Math.round((ev.loaded / ev.total) * 100)));
      }
    };
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  title,
  subtitle,
  accept,
  kind,
  multiple = false,
  maxSizeMB = 10,
  maxFiles = 12,
  files,
  onFilesChange,
  onPreview,
  onNotify,
  coverImageId,
  onSetCover,
  compact = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [uploadingName, setUploadingName] = useState<string>('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleIncoming = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setLocalError(null);
    const incoming = Array.from(fileList);

    if (multiple && files.length + incoming.length > maxFiles) {
      const msg = `You can upload up to ${maxFiles} files here.`;
      setLocalError(msg);
      onNotify?.(msg, 'error');
      return;
    }

    const toProcess = multiple ? incoming : [incoming[0]];
    const added: UploadedAsset[] = [];

    for (const file of toProcess) {
      if (file.size > maxSizeMB * 1024 * 1024) {
        const msg = `"${file.name}" exceeds the ${maxSizeMB} MB limit.`;
        setLocalError(msg);
        onNotify?.(msg, 'error');
        continue;
      }

      setUploadingName(file.name);
      setProgress(12);

      try {
        // NOTE: For production backend integration, swap readFileAsDataUrl with
        // a multipart POST /api/uploads or Supabase Storage signed upload URL.
        const url =
          kind === 'video' && file.size > 4 * 1024 * 1024
            ? URL.createObjectURL(file)
            : await readFileAsDataUrl(file, (pct) => setProgress(pct));

        setProgress(65);
        await new Promise((r) => setTimeout(r, 180));
        setProgress(92);
        await new Promise((r) => setTimeout(r, 140));
        setProgress(100);

        const inferredKind: UploadedFileKind = file.type.startsWith('image/')
          ? 'image'
          : file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
          ? 'pdf'
          : file.type.startsWith('video/')
          ? 'video'
          : kind;

        added.push({
          id: `asset-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          sizeBytes: file.size,
          mimeType: file.type || (inferredKind === 'pdf' ? 'application/pdf' : 'application/octet-stream'),
          kind: inferredKind,
          url,
          uploadedAt: new Date().toISOString(),
        });
      } catch (err: any) {
        const msg = err?.message || `Upload failed for ${file.name}`;
        setLocalError(msg);
        onNotify?.(msg, 'error');
      }
    }

    if (added.length > 0) {
      const next = multiple ? [...files, ...added] : added;
      onFilesChange(next);
      onNotify?.(
        added.length === 1
          ? `Uploaded "${added[0].name}" successfully.`
          : `Uploaded ${added.length} files successfully.`,
        'success'
      );
    }

    setTimeout(() => {
      setProgress(null);
      setUploadingName('');
    }, 350);

    if (inputRef.current) inputRef.current.value = '';
  };

  const handleRemove = (id: string) => {
    onFilesChange(files.filter((f) => f.id !== id));
    onNotify?.('File removed.', 'info');
  };

  const Icon = kind === 'pdf' ? FileText : kind === 'video' ? Film : ImageIcon;

  return (
    <div className="space-y-2.5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleIncoming(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={cn(
          'relative rounded-2xl border-2 border-dashed transition-all cursor-pointer group',
          compact ? 'p-4' : 'p-6',
          dragging
            ? 'border-emerald-500 bg-emerald-50/80 scale-[1.01]'
            : 'border-gray-200 bg-gray-50/70 hover:border-emerald-400 hover:bg-emerald-50/30'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(e) => handleIncoming(e.target.files)}
        />

        <div className={cn('flex items-center gap-3.5', compact ? 'flex-row text-left' : 'flex-col text-center')}>
          <div
            className={cn(
              'rounded-2xl bg-white border border-emerald-100 text-emerald-600 shadow-sm flex items-center justify-center shrink-0 transition-transform group-hover:scale-105',
              compact ? 'w-10 h-10' : 'w-12 h-12'
            )}
          >
            <UploadCloud className={compact ? 'w-5 h-5' : 'w-6 h-6'} />
          </div>

          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-gray-800">{title}</p>
            <p className="text-[11px] text-gray-500 mt-0.5">
              {subtitle || `Drag & drop or click to browse • Max ${maxSizeMB} MB`}
            </p>
          </div>
        </div>

        {/* Upload Progress Bar */}
        {progress !== null && (
          <div className="mt-3 pt-3 border-t border-emerald-200/70 space-y-1.5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-800">
              <span className="truncate pr-2">Uploading {uploadingName}...</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-emerald-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {localError && (
        <p className="text-[11px] font-medium text-rose-600">{localError}</p>
      )}

      {/* Uploaded File Previews */}
      {files.length > 0 && (
        <div
          className={cn(
            kind === 'image' && files.length > 1
              ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3'
              : 'space-y-2'
          )}
        >
          {files.map((asset) => {
            const isCover = coverImageId === asset.id;
            if (kind === 'image' && files.length > 1 && asset.url) {
              return (
                <div
                  key={asset.id}
                  className={cn(
                    'relative group rounded-2xl overflow-hidden border bg-white shadow-sm',
                    isCover ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-gray-200'
                  )}
                >
                  <img
                    src={asset.url}
                    alt={asset.name}
                    className="w-full h-28 object-cover cursor-pointer transition-transform duration-300 group-hover:scale-105"
                    onClick={() => onPreview(asset)}
                  />
                  {isCover && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white shadow">
                      Cover
                    </span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent flex items-center justify-between gap-1">
                    <span className="text-[10px] text-white truncate px-1">{asset.name}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      {onSetCover && !isCover && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSetCover(asset.id);
                          }}
                          title="Set as cover image"
                          className="p-1 rounded-lg bg-white/90 text-amber-600 hover:bg-amber-50"
                        >
                          <Star className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPreview(asset);
                        }}
                        title="Preview"
                        className="p-1 rounded-lg bg-white/90 text-emerald-700 hover:bg-emerald-50"
                      >
                        <Eye className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemove(asset.id);
                        }}
                        title="Remove"
                        className="p-1 rounded-lg bg-white/90 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={asset.id}
                className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-emerald-100 bg-white shadow-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {asset.kind === 'image' && asset.url ? (
                    <img
                      src={asset.url}
                      alt={asset.name}
                      className="w-11 h-11 rounded-lg object-cover border border-gray-200 cursor-pointer shrink-0"
                      onClick={() => onPreview(asset)}
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-semibold text-gray-900 truncate">{asset.name}</p>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    </div>
                    <p className="text-[11px] text-gray-500">{formatBytes(asset.sizeBytes)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPreview(asset)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Preview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(asset.id)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    aria-label={`Remove ${asset.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
