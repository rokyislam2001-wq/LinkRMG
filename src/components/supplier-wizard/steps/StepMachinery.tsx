import React, { useRef } from 'react';
import {
  Cpu,
  ImagePlus,
  Plus,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  SupplierMachineItem,
  UploadedAsset,
} from '../../../types/supplierRegistration';
import { MACHINE_BRAND_SUGGESTIONS } from '../../../lib/supplierRegistrationConstants';

interface StepMachineryProps {
  items: SupplierMachineItem[];
  onChange: (next: SupplierMachineItem[]) => void;
  onPreview: (asset: UploadedAsset) => void;
  onNotify: (msg: string, variant?: 'success' | 'error' | 'info') => void;
}

const cellInput =
  'w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20';

export const StepMachinery: React.FC<StepMachineryProps> = ({
  items,
  onChange,
  onPreview,
  onNotify,
}) => {
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const totalUnits = items.reduce((sum, m) => sum + (Number(m.quantity) || 0), 0);
  const newestYear = items.reduce((max, m) => {
    const yr = Number(m.installationYear);
    return !Number.isNaN(yr) && yr > max ? yr : max;
  }, 0);

  const addRow = () => {
    onChange([
      ...items,
      {
        id: `mac-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        machineName: '',
        brand: '',
        model: '',
        quantity: '',
        installationYear: '',
        machineImage: null,
      },
    ]);
  };

  const updateRow = (id: string, patch: Partial<SupplierMachineItem>) => {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const removeRow = (id: string) => {
    if (items.length === 1) {
      updateRow(id, {
        machineName: '',
        brand: '',
        model: '',
        quantity: '',
        installationYear: '',
        machineImage: null,
      });
      return;
    }
    onChange(items.filter((item) => item.id !== id));
  };

  const handleImagePick = (id: string, fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please select a valid image file (PNG, JPG, WEBP).', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onNotify('Machine image must be under 5 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateRow(id, {
        machineImage: {
          id: `mimg-${Date.now()}`,
          name: file.name,
          sizeBytes: file.size,
          mimeType: file.type,
          kind: 'image',
          url: String(reader.result),
          uploadedAt: new Date().toISOString(),
        },
      });
      onNotify(`Attached photo "${file.name}".`, 'success');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6 animate-wizard-step">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-100">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">
              Machinery &amp; Equipment
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              List key sewing, knitting, cutting, washing, dyeing, or laser equipment to demonstrate technical readiness.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={addRow}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add More Machine</span>
        </button>
      </div>

      {/* Summary Badges */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-100">
          <span className="text-[11px] font-semibold text-emerald-700 block">Machine Types</span>
          <strong className="text-xl font-black text-rmg-950 tabular-nums">
            {items.filter((i) => i.machineName.trim()).length}
          </strong>
        </div>
        <div className="p-3.5 rounded-2xl bg-teal-50/70 border border-teal-100">
          <span className="text-[11px] font-semibold text-teal-700 block">Total Units</span>
          <strong className="text-xl font-black text-rmg-950 tabular-nums">
            {totalUnits.toLocaleString()}
          </strong>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-gray-200">
          <span className="text-[11px] font-semibold text-gray-600 block">Newest Install</span>
          <strong className="text-xl font-black text-gray-900 tabular-nums">
            {newestYear > 0 ? newestYear : '—'}
          </strong>
        </div>
      </div>

      {/* Brand Datalist */}
      <datalist id="rmg-machine-brands">
        {MACHINE_BRAND_SUGGESTIONS.map((b) => (
          <option key={b} value={b} />
        ))}
      </datalist>

      {/* Desktop Dynamic Table */}
      <div className="hidden md:block rounded-2xl border border-gray-200 overflow-hidden shadow-xs bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-rmg-950 text-white text-[11px] uppercase tracking-wider">
                <th className="py-3 px-3.5 font-bold w-[22%]">Machine Name</th>
                <th className="py-3 px-3 font-bold w-[16%]">Brand</th>
                <th className="py-3 px-3 font-bold w-[17%]">Model</th>
                <th className="py-3 px-3 font-bold w-[11%]">Quantity</th>
                <th className="py-3 px-3 font-bold w-[13%]">Install Year</th>
                <th className="py-3 px-3 font-bold w-[15%]">Machine Image</th>
                <th className="py-3 px-3 font-bold text-right w-[6%]">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((row) => (
                <tr key={row.id} className="hover:bg-emerald-50/30 transition-colors">
                  <td className="p-2.5">
                    <input
                      type="text"
                      value={row.machineName}
                      onChange={(e) => updateRow(row.id, { machineName: e.target.value })}
                      placeholder="e.g. Single Needle Lockstitch"
                      className={cellInput}
                    />
                  </td>
                  <td className="p-2.5">
                    <input
                      type="text"
                      list="rmg-machine-brands"
                      value={row.brand}
                      onChange={(e) => updateRow(row.id, { brand: e.target.value })}
                      placeholder="e.g. Juki"
                      className={cellInput}
                    />
                  </td>
                  <td className="p-2.5">
                    <input
                      type="text"
                      value={row.model}
                      onChange={(e) => updateRow(row.id, { model: e.target.value })}
                      placeholder="DDL-9000C"
                      className={cellInput}
                    />
                  </td>
                  <td className="p-2.5">
                    <input
                      type="number"
                      min={1}
                      value={row.quantity}
                      onChange={(e) => updateRow(row.id, { quantity: e.target.value })}
                      placeholder="120"
                      className={cellInput}
                    />
                  </td>
                  <td className="p-2.5">
                    <input
                      type="number"
                      min={1970}
                      max={2026}
                      value={row.installationYear}
                      onChange={(e) => updateRow(row.id, { installationYear: e.target.value })}
                      placeholder="2023"
                      className={cellInput}
                    />
                  </td>
                  <td className="p-2.5">
                    <input
                      ref={(el) => {
                        fileRefs.current[row.id] = el;
                      }}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => handleImagePick(row.id, e.target.files)}
                    />
                    {row.machineImage?.url ? (
                      <div className="flex items-center gap-2">
                        <img
                          src={row.machineImage.url}
                          alt={row.machineName || 'Machine'}
                          onClick={() => row.machineImage && onPreview(row.machineImage)}
                          className="w-9 h-9 rounded-lg object-cover border border-emerald-200 cursor-pointer hover:scale-105 transition-transform"
                        />
                        <button
                          type="button"
                          onClick={() => fileRefs.current[row.id]?.click()}
                          className="text-[11px] font-semibold text-emerald-700 hover:underline"
                        >
                          Change
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileRefs.current[row.id]?.click()}
                        className="w-full py-2 px-2.5 rounded-lg border border-dashed border-gray-300 hover:border-emerald-500 hover:bg-emerald-50 text-[11px] font-semibold text-gray-600 hover:text-emerald-800 inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>Upload</span>
                      </button>
                    )}
                  </td>
                  <td className="p-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => removeRow(row.id)}
                      className="p-2 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      aria-label="Delete machine row"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Stacked Cards */}
      <div className="md:hidden space-y-3">
        {items.map((row, idx) => (
          <div
            key={row.id}
            className="p-4 rounded-2xl border border-gray-200 bg-white shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
                <Wrench className="w-3.5 h-3.5" />
                Machine #{idx + 1}
              </span>
              <button
                type="button"
                onClick={() => removeRow(row.id)}
                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="col-span-2">
                <input
                  type="text"
                  value={row.machineName}
                  onChange={(e) => updateRow(row.id, { machineName: e.target.value })}
                  placeholder="Machine Name *"
                  className={cellInput}
                />
              </div>
              <input
                type="text"
                list="rmg-machine-brands"
                value={row.brand}
                onChange={(e) => updateRow(row.id, { brand: e.target.value })}
                placeholder="Brand"
                className={cellInput}
              />
              <input
                type="text"
                value={row.model}
                onChange={(e) => updateRow(row.id, { model: e.target.value })}
                placeholder="Model"
                className={cellInput}
              />
              <input
                type="number"
                min={1}
                value={row.quantity}
                onChange={(e) => updateRow(row.id, { quantity: e.target.value })}
                placeholder="Quantity"
                className={cellInput}
              />
              <input
                type="number"
                min={1970}
                max={2026}
                value={row.installationYear}
                onChange={(e) => updateRow(row.id, { installationYear: e.target.value })}
                placeholder="Install Year"
                className={cellInput}
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <input
                ref={(el) => {
                  fileRefs.current[row.id] = el;
                }}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => handleImagePick(row.id, e.target.files)}
              />
              {row.machineImage?.url ? (
                <div className="flex items-center gap-2">
                  <img
                    src={row.machineImage.url}
                    alt={row.machineName}
                    onClick={() => row.machineImage && onPreview(row.machineImage)}
                    className="w-10 h-10 rounded-lg object-cover border border-emerald-200"
                  />
                  <span className="text-[11px] font-medium text-gray-600 truncate max-w-[140px]">
                    {row.machineImage.name}
                  </span>
                </div>
              ) : (
                <span className="text-[11px] text-gray-400">No photo attached</span>
              )}
              <button
                type="button"
                onClick={() => fileRefs.current[row.id]?.click()}
                className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 text-[11px] font-bold inline-flex items-center gap-1"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                {row.machineImage ? 'Replace' : 'Upload Photo'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Add Button */}
      <button
        type="button"
        onClick={addRow}
        className="w-full py-3 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50 text-emerald-800 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
      >
        <Plus className="w-4 h-4" />
        <span>Add More Machine Row</span>
      </button>
    </div>
  );
};
