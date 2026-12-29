import React, { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { Supplier, SupplierCategory } from '../types';
import { VerificationBadge } from '../components/common/Badge';
import { InquiryModal } from '../components/factory/InquiryModal';
import { Search, MapPin, Tag, Mail, Phone, ArrowRight, Plus } from 'lucide-react';

const SUPPLIER_CATEGORIES: (SupplierCategory | 'All Categories')[] = [
  'All Categories',
  'Fabric & Yarn',
  'Buttons & Zippers (Accessories)',
  'Packaging Materials',
  'Sewing & Industrial Machinery',
  'Dyeing, Washing & Printing',
  'Testing Laboratories',
  'Compliance & Consulting Services'
];

export const SupplierDirectoryPage: React.FC = () => {
  const { suppliers } = useData();
  const [searchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(searchParams.get('cat') || 'All Categories');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');
  const [inquirySupplier, setInquirySupplier] = useState<Supplier | null>(null);

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter(s => {
      if (s.verificationStatus === 'suspended') return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesName = s.companyName.toLowerCase().includes(q);
        const matchesDesc = s.description.toLowerCase().includes(q);
        const matchesCat = s.category.toLowerCase().includes(q);
        const matchesProd = s.products.some(p => p.productName.toLowerCase().includes(q));
        if (!matchesName && !matchesDesc && !matchesCat && !matchesProd) return false;
      }

      if (selectedCategory !== 'All Categories' && s.category !== selectedCategory) {
        return false;
      }

      if (selectedDistrict && s.district.toLowerCase() !== selectedDistrict.toLowerCase()) {
        return false;
      }

      return true;
    });
  }, [suppliers, searchQuery, selectedCategory, selectedDistrict]);

  return (
    <div className="bg-surface-muted min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
              <span>Home</span>
              <span>/</span>
              <span className="text-gray-900 font-semibold">Supplier Marketplace</span>
            </div>

            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
              Bangladesh RMG Supplier Marketplace
            </h1>
            <p className="text-sm text-gray-600 mt-1 max-w-2xl">
              Find domestic fabric spinners, trims, zipper innovators, sewing machinery distributors, and accredited testing laboratories.
            </p>
          </div>

          <Link
            to="/suppliers/register"
            className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Register as Supplier</span>
          </Link>
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm mb-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            
            {/* Search */}
            <div className="sm:col-span-5 relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search raw material, product, or supplier..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
              />
            </div>

            {/* Category Dropdown */}
            <div className="sm:col-span-4">
              <select
                value={selectedCategory}
                onChange={e => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800 bg-white"
              >
                {SUPPLIER_CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* District Dropdown */}
            <div className="sm:col-span-3">
              <select
                value={selectedDistrict}
                onChange={e => setSelectedDistrict(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800 bg-white"
              >
                <option value="">All Locations</option>
                <option value="Dhaka">Dhaka</option>
                <option value="Gazipur">Gazipur</option>
                <option value="Narayanganj">Narayanganj</option>
                <option value="Chattogram">Chattogram</option>
              </select>
            </div>

          </div>

          {/* Quick Category Chips */}
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-gray-100">
            {SUPPLIER_CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  selectedCategory === cat
                    ? 'bg-rmg-900 text-white font-bold'
                    : 'bg-surface-muted text-gray-600 hover:bg-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Suppliers List Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredSuppliers.map(supplier => (
            <div
              key={supplier.id}
              className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-card-hover hover:border-rmg-700 transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-rmg-100 text-rmg-900">
                    {supplier.category}
                  </span>
                  <VerificationBadge status={supplier.verificationStatus} size="sm" />
                </div>

                <h3 className="text-lg font-bold text-gray-900 leading-snug">
                  {supplier.companyName}
                </h3>

                <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-1 mb-3">
                  <MapPin className="w-3.5 h-3.5 text-rmg-800 shrink-0" />
                  <span>{supplier.address}, {supplier.district}</span>
                </div>

                <p className="text-xs text-gray-600 leading-relaxed mb-4">
                  {supplier.description}
                </p>

                {/* Products Catalog */}
                <div className="bg-surface-muted p-3.5 rounded-xl border border-gray-100 space-y-2">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">
                    Catalog Items & Minimum Order Quantities
                  </span>
                  {supplier.products.map(prod => (
                    <div key={prod.id} className="text-xs flex items-start justify-between gap-2 border-b border-gray-200/40 last:border-0 pb-1.5 last:pb-0">
                      <div>
                        <strong className="text-gray-900 block">{prod.productName}</strong>
                        <span className="text-gray-500 text-[11px]">{prod.description}</span>
                      </div>
                      <span className="text-[11px] font-semibold text-rmg-800 shrink-0 bg-white px-2 py-0.5 rounded border border-gray-200">
                        MOQ: {prod.minimumOrderQuantity.toLocaleString()} {prod.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions & Contacts */}
              <div className="mt-6 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="text-gray-500 space-y-0.5">
                  <div className="flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-gray-400" />
                    <span>{supplier.contactEmail}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-gray-400" />
                    <span>{supplier.contactPhone}</span>
                  </div>
                </div>

                <button
                  onClick={() => setInquirySupplier(supplier)}
                  className="px-4 py-2 bg-rmg-900 hover:bg-rmg-800 text-white rounded-xl font-bold transition-colors flex items-center gap-1.5 shadow-sm"
                >
                  <span>Send Inquiry</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

      </div>

      <InquiryModal
        isOpen={!!inquirySupplier}
        onClose={() => setInquirySupplier(null)}
        targetSupplier={inquirySupplier}
      />
    </div>
  );
};
