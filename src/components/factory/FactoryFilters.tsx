import React from 'react';
import { Search, Filter, RotateCcw, ShieldCheck, Check } from 'lucide-react';

export interface FilterState {
  search: string;
  district: string;
  type: string;
  verifiedOnly: boolean;
  maxMoq: number;
  certifications: string[];
  sortBy: 'featured' | 'capacity_desc' | 'moq_asc' | 'score_desc' | 'name_asc';
}

interface FactoryFiltersProps {
  filters: FilterState;
  onChange: (updated: FilterState) => void;
  onReset: () => void;
  totalResults: number;
}

const DISTRICTS = [
  'All Districts',
  'Gazipur',
  'Narayanganj',
  'Dhaka',
  'Chattogram',
  'Mymensingh'
];

const MANUFACTURING_TYPES = [
  'All Types',
  'Knitwear',
  'Woven',
  'Denim',
  'Outerwear',
  'Sweater',
  'Sportswear',
  'Activewear'
];

const AVAILABLE_CERTS = [
  'BSCI',
  'OEKO-TEX Standard 100',
  'WRAP',
  'GOTS',
  'LEED Certified',
  'SEDEX SMETA',
  'ISO 9001',
  'ISO 14001',
  'HIGG Index'
];

export const FactoryFilters: React.FC<FactoryFiltersProps> = ({
  filters,
  onChange,
  onReset,
  totalResults
}) => {
  const handleCertToggle = (cert: string) => {
    const updated = filters.certifications.includes(cert)
      ? filters.certifications.filter(c => c !== cert)
      : [...filters.certifications, cert];
    onChange({ ...filters, certifications: updated });
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-5">
      {/* Search Bar */}
      <div>
        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
          Search Directory
        </label>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={filters.search}
            onChange={e => onChange({ ...filters, search: e.target.value })}
            placeholder="Search factory name, product, or machinery..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-rmg-800 focus:border-transparent placeholder-gray-400"
          />
        </div>
      </div>

      {/* District & Location */}
      <div>
        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
          District / RMG Zone
        </label>
        <select
          value={filters.district}
          onChange={e => onChange({ ...filters, district: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-rmg-800 bg-white"
        >
          {DISTRICTS.map(d => (
            <option key={d} value={d === 'All Districts' ? '' : d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      {/* Manufacturing Type */}
      <div>
        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
          Manufacturing Type
        </label>
        <select
          value={filters.type}
          onChange={e => onChange({ ...filters, type: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-rmg-800 bg-white"
        >
          {MANUFACTURING_TYPES.map(t => (
            <option key={t} value={t === 'All Types' ? '' : t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Verified Only Toggle */}
      <div className="pt-2 border-t border-gray-100">
        <label className="flex items-center gap-2 text-sm text-gray-800 font-medium cursor-pointer select-none">
          <input
            type="checkbox"
            checked={filters.verifiedOnly}
            onChange={e => onChange({ ...filters, verifiedOnly: e.target.checked })}
            className="rounded text-rmg-800 focus:ring-rmg-700 w-4 h-4"
          />
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Verified Profiles Only
          </span>
        </label>
      </div>

      {/* MOQ Slider */}
      <div className="pt-2 border-t border-gray-100">
        <div className="flex items-center justify-between text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
          <span>Max Minimum Order (MOQ)</span>
          <span className="text-rmg-800 font-extrabold">
            {filters.maxMoq >= 10000 ? 'Any MOQ' : `≤ ${filters.maxMoq.toLocaleString()} pcs`}
          </span>
        </div>
        <input
          type="range"
          min={1000}
          max={10000}
          step={500}
          value={filters.maxMoq}
          onChange={e => onChange({ ...filters, maxMoq: Number(e.target.value) })}
          className="w-full accent-rmg-800 cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-gray-400 mt-1">
          <span>1,000 pcs</span>
          <span>5,000 pcs</span>
          <span>10,000+ pcs</span>
        </div>
      </div>

      {/* Certifications Checklist */}
      <div className="pt-2 border-t border-gray-100">
        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
          Required Certifications
        </label>
        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
          {AVAILABLE_CERTS.map(cert => {
            const isChecked = filters.certifications.includes(cert);
            return (
              <label 
                key={cert}
                className="flex items-center gap-2 text-xs text-gray-700 hover:text-gray-900 cursor-pointer select-none py-0.5"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleCertToggle(cert)}
                  className="rounded text-rmg-800 focus:ring-rmg-700 w-3.5 h-3.5"
                />
                <span className={isChecked ? 'font-semibold text-rmg-900' : ''}>{cert}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Sort Options */}
      <div className="pt-2 border-t border-gray-100">
        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
          Sort Results By
        </label>
        <select
          value={filters.sortBy}
          onChange={e => onChange({ ...filters, sortBy: e.target.value as FilterState['sortBy'] })}
          className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-rmg-800 bg-white"
        >
          <option value="featured">Featured & Recommended</option>
          <option value="capacity_desc">Monthly Capacity (High to Low)</option>
          <option value="moq_asc">Minimum Order (Low to High)</option>
          <option value="score_desc">Audit Compliance Score</option>
          <option value="name_asc">Company Name (A-Z)</option>
        </select>
      </div>

      {/* Footer Reset & Count */}
      <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
        <span className="text-gray-500 font-medium">{totalResults} factories found</span>
        <button
          onClick={onReset}
          className="text-gray-500 hover:text-rmg-800 flex items-center gap-1 font-semibold transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Filters</span>
        </button>
      </div>
    </div>
  );
};
