import React, { useState } from 'react';
import {
  Briefcase,
  Building,
  Check,
  Clock,
  Factory as FactoryIcon,
  Gauge,
  Layers,
  Package,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import {
  SupplierBusinessDetails,
  SupplierFactoryCategory,
  SupplierProductEntry,
  SupplierProductionCapacity,
} from '../../../types/supplierRegistration';
import {
  EXPORT_MARKETS_LIST,
  FACTORY_CATEGORY_OPTIONS,
} from '../../../lib/supplierRegistrationConstants';
import { SearchableSelect } from '../SearchableSelect';
import { cn } from '../../../lib/utils';

const inputClass =
  'w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 placeholder:text-gray-400 transition-all focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 hover:border-emerald-300';

const labelClass = 'block text-xs font-semibold text-gray-700 mb-1.5';

interface StepBusinessProductsProps {
  data: SupplierBusinessDetails;
  onChange: (patch: Partial<SupplierBusinessDetails>) => void;
  errors?: Record<string, string>;
}

const OEM_OPTIONS: {
  value: SupplierBusinessDetails['oemOdmCapability'];
  title: string;
  desc: string;
}[] = [
  { value: 'Both OEM & ODM', title: 'Both OEM & ODM', desc: 'Full-package design + custom buyer tech packs' },
  { value: 'OEM Only', title: 'OEM Only', desc: 'Manufacture strictly to buyer specs & patterns' },
  { value: 'ODM Only', title: 'ODM Only', desc: 'In-house R&D collections ready for private label' },
  { value: 'CMT / Sub-Contract', title: 'CMT / Sub-Contract', desc: 'Cut, make & trim manufacturing services' },
];

export const StepBusinessProducts: React.FC<StepBusinessProductsProps> = ({
  data,
  onChange,
  errors = {},
}) => {
  const [newProdName, setNewProdName] = useState('');
  const [newProdCat, setNewProdCat] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');

  const toggleCategory = (cat: SupplierFactoryCategory) => {
    const exists = data.factoryCategories.includes(cat);
    const next = exists
      ? data.factoryCategories.filter((c) => c !== cat)
      : [...data.factoryCategories, cat];
    onChange({ factoryCategories: next });
  };

  const addProductLine = () => {
    if (!newProdName.trim()) return;
    const entry: SupplierProductEntry = {
      id: `pl-${Date.now()}`,
      name: newProdName.trim(),
      category: newProdCat || data.factoryCategories[0] || 'General RMG',
      description: newProdDesc.trim(),
    };
    onChange({ productLines: [...data.productLines, entry] });
    setNewProdName('');
    setNewProdCat('');
    setNewProdDesc('');
  };

  const removeProductLine = (id: string) => {
    onChange({ productLines: data.productLines.filter((p) => p.id !== id) });
  };

  return (
    <div className="space-y-6 animate-wizard-step">
      {/* Header */}
      <div className="flex items-start gap-3.5 pb-5 border-b border-gray-100">
        <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
          <Briefcase className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">
            Business &amp; Product Details
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Select your manufacturing categories, showcase product expertise, export regions, and MOQ capabilities.
          </p>
        </div>
      </div>

      {/* 10 Factory Category Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-gray-800 uppercase tracking-wider">
            Factory Category <span className="text-rose-500">*</span>
          </label>
          <span className="text-xs font-semibold text-emerald-700">
            {data.factoryCategories.length} selected
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {FACTORY_CATEGORY_OPTIONS.map((cat) => {
            const active = data.factoryCategories.includes(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => toggleCategory(cat.id)}
                className={cn(
                  'relative p-3.5 rounded-2xl border-2 text-left transition-all duration-200 group',
                  active
                    ? 'border-emerald-600 bg-emerald-50/80 shadow-md -translate-y-0.5'
                    : 'border-gray-200 bg-white hover:border-emerald-300 hover:shadow-sm'
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <div
                    className={cn(
                      'w-8 h-8 rounded-xl bg-gradient-to-br text-white flex items-center justify-center shadow-sm text-xs font-black',
                      cat.accent
                    )}
                  >
                    {cat.label.slice(0, 2).toUpperCase()}
                  </div>
                  <div
                    className={cn(
                      'w-5 h-5 rounded-full border flex items-center justify-center transition-colors',
                      active
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-gray-300 bg-white'
                    )}
                  >
                    {active && <Check className="w-3 h-3" />}
                  </div>
                </div>
                <p className="text-xs font-extrabold text-gray-900">{cat.label}</p>
                <p className="text-[10px] text-gray-500 mt-0.5 leading-snug line-clamp-2">
                  {cat.description}
                </p>
              </button>
            );
          })}
        </div>
        {errors.factoryCategories && (
          <p className="text-[11px] text-rose-600 font-medium">{errors.factoryCategories}</p>
        )}
      </div>

      {/* Product Details Summary */}
      <div>
        <label className={labelClass}>
          Product Details &amp; Specialization <span className="text-rose-500">*</span>
        </label>
        <textarea
          rows={3}
          value={data.productDetails}
          onChange={(e) => onChange({ productDetails: e.target.value })}
          placeholder="Describe your core apparel/material lines, fabric GSM ranges, sustainability options, wash techniques, and buyer segments..."
          className={`${inputClass} ${errors.productDetails ? 'border-rose-400 bg-rose-50/30' : ''}`}
        />
        {errors.productDetails && (
          <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.productDetails}</p>
        )}
      </div>

      {/* Dynamic Product Lines */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-gray-200 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-emerald-700" />
            <h3 className="text-xs font-extrabold text-gray-900 uppercase tracking-wider">
              Key Product Lines (Add More)
            </h3>
          </div>
          <span className="text-[11px] text-gray-500 font-medium">
            {data.productLines.length} item(s)
          </span>
        </div>

        {data.productLines.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.productLines.map((prod) => (
              <div
                key={prod.id}
                className="p-3.5 rounded-xl bg-white border border-gray-200 shadow-xs flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 mb-1">
                    {prod.category}
                  </span>
                  <p className="text-xs font-bold text-gray-900 truncate">{prod.name}</p>
                  {prod.description && (
                    <p className="text-[11px] text-gray-500 mt-0.5">{prod.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeProductLine(prod.id)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 shrink-0"
                  aria-label="Remove product line"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-1">
          <input
            type="text"
            value={newProdName}
            onChange={(e) => setNewProdName(e.target.value)}
            placeholder="Product name (e.g. Organic Polo Shirt)"
            className={`${inputClass} sm:col-span-4 py-2 text-xs`}
          />
          <input
            type="text"
            value={newProdCat}
            onChange={(e) => setNewProdCat(e.target.value)}
            placeholder="Category (e.g. Knitwear)"
            className={`${inputClass} sm:col-span-3 py-2 text-xs`}
          />
          <input
            type="text"
            value={newProdDesc}
            onChange={(e) => setNewProdDesc(e.target.value)}
            placeholder="Spec / GSM / finish note"
            className={`${inputClass} sm:col-span-3 py-2 text-xs`}
          />
          <button
            type="button"
            onClick={addProductLine}
            disabled={!newProdName.trim()}
            className="sm:col-span-2 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Export Markets & MOQ */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
        <div className="md:col-span-7">
          <SearchableSelect
            multiple
            label="Export Markets"
            required
            placeholder="Search & select destination countries/regions..."
            options={EXPORT_MARKETS_LIST}
            value={data.exportMarkets}
            onChange={(vals) => onChange({ exportMarkets: vals })}
            error={errors.exportMarkets}
          />
        </div>

        <div className="md:col-span-3">
          <label className={labelClass}>
            MOQ (Minimum Order) <span className="text-rose-500">*</span>
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              value={data.moq}
              onChange={(e) => onChange({ moq: e.target.value })}
              placeholder="e.g. 2500"
              className={`${inputClass} flex-1 min-w-0 ${errors.moq ? 'border-rose-400 bg-rose-50/30' : ''}`}
            />
            <select
              value={data.moqUnit}
              onChange={(e) => onChange({ moqUnit: e.target.value as SupplierBusinessDetails['moqUnit'] })}
              className="px-2.5 py-2.5 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-700 focus:outline-none focus:border-emerald-600"
            >
              <option value="pcs">pcs</option>
              <option value="dozens">dozens</option>
              <option value="kg">kg</option>
              <option value="yards">yards</option>
              <option value="meters">meters</option>
              <option value="sets">sets</option>
            </select>
          </div>
          {errors.moq && (
            <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.moq}</p>
          )}
        </div>

        <div className="md:col-span-2">
          <label className={labelClass}>Avg Lead Time</label>
          <input
            type="text"
            value={data.leadTimeDays}
            onChange={(e) => onChange({ leadTimeDays: e.target.value })}
            placeholder="45-60 days"
            className={inputClass}
          />
        </div>
      </div>

      {/* OEM / ODM Capability Cards */}
      <div className="space-y-2.5">
        <label className="text-xs font-bold text-gray-800 uppercase tracking-wider">
          OEM / ODM Capability <span className="text-rose-500">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {OEM_OPTIONS.map((opt) => {
            const active = data.oemOdmCapability === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ oemOdmCapability: opt.value })}
                className={cn(
                  'p-4 rounded-2xl border-2 text-left transition-all',
                  active
                    ? 'border-emerald-600 bg-emerald-50/70 shadow-sm'
                    : 'border-gray-200 bg-white hover:border-emerald-300'
                )}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <Sparkles
                    className={cn('w-4 h-4', active ? 'text-emerald-600' : 'text-gray-400')}
                  />
                  {active && (
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>
                <p className="text-xs font-extrabold text-gray-900">{opt.title}</p>
                <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface StepProductionCapacityProps {
  data: SupplierProductionCapacity;
  onChange: (patch: Partial<SupplierProductionCapacity>) => void;
  errors?: Record<string, string>;
}

export const StepProductionCapacity: React.FC<StepProductionCapacityProps> = ({
  data,
  onChange,
  errors = {},
}) => {
  const handleMonthlyChange = (val: string) => {
    const num = Number(val);
    onChange({
      monthlyCapacity: val,
      ...(data.autoCalcAnnual && !Number.isNaN(num) && val !== ''
        ? { annualCapacity: String(Math.round(num * 12)) }
        : val === '' && data.autoCalcAnnual
        ? { annualCapacity: '' }
        : {}),
    });
  };

  const formattedMonthly = data.monthlyCapacity
    ? Number(data.monthlyCapacity).toLocaleString()
    : '—';
  const formattedAnnual = data.annualCapacity
    ? Number(data.annualCapacity).toLocaleString()
    : '—';

  const kpiCards = [
    {
      label: 'Monthly Output',
      value: formattedMonthly,
      unit: data.monthlyUnit,
      icon: Gauge,
      color: 'from-emerald-600 to-teal-700',
    },
    {
      label: 'Annual Capacity',
      value: formattedAnnual,
      unit: data.monthlyUnit,
      icon: FactoryIcon,
      color: 'from-rmg-900 to-emerald-800',
    },
    {
      label: 'Production Lines',
      value: data.numberOfLines || '—',
      unit: 'Active lines',
      icon: Layers,
      color: 'from-teal-600 to-cyan-700',
    },
    {
      label: 'Workforce',
      value: data.totalEmployees ? Number(data.totalEmployees).toLocaleString() : '—',
      unit: 'Employees',
      icon: Users,
      color: 'from-emerald-700 to-green-800',
    },
  ];

  return (
    <div className="space-y-6 animate-wizard-step">
      {/* Header */}
      <div className="flex items-start gap-3.5 pb-5 border-b border-gray-100">
        <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
          <Gauge className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">
            Production Capacity
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Share real-time operational scale so global buyers can match order volumes with your factory throughput.
          </p>
        </div>
      </div>

      {/* Live Production Capacity KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl p-4 bg-gradient-to-br ${card.color} text-white shadow-md relative overflow-hidden`}
            >
              <div className="absolute -right-4 -top-4 w-20 h-20 rounded-full bg-white/10" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-emerald-100">
                  {card.label}
                </span>
                <Icon className="w-4 h-4 text-lime-accent" />
              </div>
              <div className="text-xl sm:text-2xl font-black tracking-tight tabular-nums truncate">
                {card.value}
              </div>
              <span className="text-[10px] font-medium text-emerald-100/80 uppercase tracking-wider">
                {card.unit}
              </span>
            </div>
          );
        })}
      </div>

      {/* Capacity Fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        <div>
          <label className={labelClass}>
            Monthly Production Capacity <span className="text-rose-500">*</span>
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              value={data.monthlyCapacity}
              onChange={(e) => handleMonthlyChange(e.target.value)}
              placeholder="e.g. 650000"
              className={`${inputClass} flex-1 min-w-0 ${errors.monthlyCapacity ? 'border-rose-400 bg-rose-50/30' : ''}`}
            />
            <select
              value={data.monthlyUnit}
              onChange={(e) => onChange({ monthlyUnit: e.target.value as SupplierProductionCapacity['monthlyUnit'] })}
              className="px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-700 focus:outline-none focus:border-emerald-600"
            >
              <option value="pcs">pcs</option>
              <option value="dozens">dozens</option>
              <option value="kg">kg</option>
              <option value="yards">yards</option>
              <option value="meters">meters</option>
            </select>
          </div>
          {errors.monthlyCapacity && (
            <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.monthlyCapacity}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-gray-700">
              Annual Production Capacity <span className="text-rose-500">*</span>
            </label>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={data.autoCalcAnnual}
                onChange={(e) => {
                  const checked = e.target.checked;
                  const num = Number(data.monthlyCapacity);
                  onChange({
                    autoCalcAnnual: checked,
                    ...(checked && data.monthlyCapacity && !Number.isNaN(num)
                      ? { annualCapacity: String(Math.round(num * 12)) }
                      : {}),
                  });
                }}
                className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
              />
              Auto ×12
            </label>
          </div>
          <input
            type="number"
            min={0}
            value={data.annualCapacity}
            disabled={data.autoCalcAnnual}
            onChange={(e) => onChange({ annualCapacity: e.target.value })}
            placeholder="e.g. 7800000"
            className={`${inputClass} disabled:bg-emerald-50/40 disabled:text-emerald-900 disabled:font-semibold`}
          />
        </div>
      </div>

      {/* Physical & Workforce Scale */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className={labelClass}>
            Number of Production Lines <span className="text-rose-500">*</span>
          </label>
          <input
            type="number"
            min={0}
            value={data.numberOfLines}
            onChange={(e) => onChange({ numberOfLines: e.target.value })}
            placeholder="e.g. 28"
            className={`${inputClass} ${errors.numberOfLines ? 'border-rose-400 bg-rose-50/30' : ''}`}
          />
          {errors.numberOfLines && (
            <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.numberOfLines}</p>
          )}
        </div>

        <div>
          <label className={labelClass}>
            Total Employees <span className="text-rose-500">*</span>
          </label>
          <input
            type="number"
            min={0}
            value={data.totalEmployees}
            onChange={(e) => onChange({ totalEmployees: e.target.value })}
            placeholder="e.g. 2450"
            className={`${inputClass} ${errors.totalEmployees ? 'border-rose-400 bg-rose-50/30' : ''}`}
          />
          {errors.totalEmployees && (
            <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.totalEmployees}</p>
          )}
        </div>

        <div>
          <label className={labelClass}>
            <span className="inline-flex items-center gap-1">
              <Building className="w-3.5 h-3.5 text-emerald-600" />
              Factory Floors
            </span>
          </label>
          <input
            type="number"
            min={1}
            value={data.factoryFloors}
            onChange={(e) => onChange({ factoryFloors: e.target.value })}
            placeholder="e.g. 6"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Total Factory Area</label>
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              value={data.totalFactoryArea}
              onChange={(e) => onChange({ totalFactoryArea: e.target.value })}
              placeholder="215000"
              className={`${inputClass} flex-1 min-w-0`}
            />
            <select
              value={data.areaUnit}
              onChange={(e) => onChange({ areaUnit: e.target.value as 'sq ft' | 'sq m' })}
              className="px-2.5 py-2.5 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-700"
            >
              <option value="sq ft">sq ft</option>
              <option value="sq m">sq m</option>
            </select>
          </div>
        </div>
      </div>

      {/* Working Shifts */}
      <div className="p-5 rounded-2xl bg-slate-50 border border-gray-200 space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-700" />
          <h3 className="text-xs font-extrabold text-gray-900 uppercase tracking-wider">
            Working Shifts &amp; Surge Note
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5">
            <label className={labelClass}>Active Working Shifts per Day</label>
            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3'].map((shift) => {
                const active = data.workingShifts === shift;
                return (
                  <button
                    key={shift}
                    type="button"
                    onClick={() => onChange({ workingShifts: shift })}
                    className={cn(
                      'py-2.5 px-3 rounded-xl border-2 text-xs font-bold transition-all',
                      active
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-emerald-300'
                    )}
                  >
                    {shift} Shift{shift !== '1' ? 's' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-2">
            <label className={labelClass}>Hours / Shift</label>
            <input
              type="number"
              min={1}
              max={12}
              value={data.workingHoursPerShift}
              onChange={(e) => onChange({ workingHoursPerShift: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="md:col-span-5">
            <label className={labelClass}>Peak Season Capacity Note</label>
            <input
              type="text"
              value={data.peakSeasonNote}
              onChange={(e) => onChange({ peakSeasonNote: e.target.value })}
              placeholder="e.g. Scalable +15% during AW/SS peak orders"
              className={inputClass}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
