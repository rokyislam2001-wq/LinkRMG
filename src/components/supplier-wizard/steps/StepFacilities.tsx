import React from 'react';
import {
  Check,
  Droplets,
  Flame,
  HardHat,
  HeartPulse,
  Layers,
  Sun,
  Utensils,
  Warehouse,
  Wind,
  Zap,
} from 'lucide-react';
import {
  FacilityKey,
  SupplierFacilityItem,
  UploadedAsset,
} from '../../../types/supplierRegistration';
import { FACILITY_OPTIONS } from '../../../lib/supplierRegistrationConstants';
import { FileDropzone } from '../FileDropzone';
import { cn } from '../../../lib/utils';

const FACILITY_ICONS: Record<FacilityKey, React.ComponentType<{ className?: string }>> = {
  production_floor: Layers,
  warehouse: Warehouse,
  generator: Zap,
  boiler: Wind,
  etp: Droplets,
  fire_safety: Flame,
  medical: HeartPulse,
  canteen: Utensils,
  worker_safety: HardHat,
  solar_energy: Sun,
};

interface StepFacilitiesProps {
  facilities: Record<FacilityKey, SupplierFacilityItem>;
  onChange: (next: Record<FacilityKey, SupplierFacilityItem>) => void;
  onPreview: (asset: UploadedAsset) => void;
  onNotify: (msg: string, variant?: 'success' | 'error' | 'info') => void;
}

export const StepFacilities: React.FC<StepFacilitiesProps> = ({
  facilities,
  onChange,
  onPreview,
  onNotify,
}) => {
  const activeCount = Object.values(facilities).filter((f) => f.available).length;
  const totalPhotos = Object.values(facilities).reduce((sum, f) => sum + f.images.length, 0);

  const updateFacility = (key: FacilityKey, patch: Partial<SupplierFacilityItem>) => {
    onChange({
      ...facilities,
      [key]: {
        ...facilities[key],
        ...patch,
      },
    });
  };

  return (
    <div className="space-y-6 animate-wizard-step">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-100">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
            <Warehouse className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">
              Factory Facilities
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Enable each infrastructure and worker welfare facility available on-site and attach photo evidence.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
            {activeCount} / {FACILITY_OPTIONS.length} Active
          </span>
          <span className="px-3 py-1.5 rounded-full bg-slate-100 border border-gray-200 text-gray-700 text-xs font-semibold">
            {totalPhotos} Photos
          </span>
        </div>
      </div>

      {/* 10 Facility Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {FACILITY_OPTIONS.map((meta) => {
          const item = facilities[meta.key];
          const Icon = FACILITY_ICONS[meta.key];

          return (
            <div
              key={meta.key}
              className={cn(
                'rounded-2xl border-2 p-5 transition-all duration-200 space-y-4',
                item.available
                  ? 'border-emerald-500 bg-emerald-50/20 shadow-md'
                  : 'border-gray-200 bg-white hover:border-emerald-200'
              )}
            >
              {/* Toggle Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                      item.available
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-gray-100 text-gray-500'
                    )}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-gray-900">
                      {meta.title}
                    </h3>
                    <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">
                      {meta.subtitle}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => updateFacility(meta.key, { available: !item.available })}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition-all shrink-0',
                    item.available
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-emerald-100 hover:text-emerald-800'
                  )}
                >
                  {item.available && <Check className="w-3 h-3" />}
                  <span>{item.available ? 'Available' : 'Enable'}</span>
                </button>
              </div>

              {/* Expanded Details & Photo Upload */}
              {item.available && (
                <div className="pt-3 border-t border-emerald-100 space-y-3 animate-wizard-step">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <div className="sm:col-span-5">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                        Capacity / Standard
                      </label>
                      <input
                        type="text"
                        value={item.capacityLabel}
                        onChange={(e) =>
                          updateFacility(meta.key, { capacityLabel: e.target.value })
                        }
                        placeholder={meta.placeholderCapacity}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
                      />
                    </div>
                    <div className="sm:col-span-7">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                        Facility Notes
                      </label>
                      <input
                        type="text"
                        value={item.notes}
                        onChange={(e) =>
                          updateFacility(meta.key, { notes: e.target.value })
                        }
                        placeholder={meta.placeholderNote}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
                      />
                    </div>
                  </div>

                  <FileDropzone
                    compact
                    multiple
                    maxFiles={6}
                    maxSizeMB={5}
                    title={`Upload ${meta.title} Images`}
                    subtitle="Drag & drop photos (PNG, JPG, WEBP)"
                    accept="image/png,image/jpeg,image/webp"
                    kind="image"
                    files={item.images}
                    onFilesChange={(nextImgs) => updateFacility(meta.key, { images: nextImgs })}
                    onPreview={onPreview}
                    onNotify={onNotify}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
