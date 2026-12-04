import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { Factory } from '../types';
import { FactoryCard } from '../components/factory/FactoryCard';
import { FactoryFilters, FilterState } from '../components/factory/FactoryFilters';
import { FactoryCompareModal } from '../components/factory/FactoryCompareModal';
import { InquiryModal } from '../components/factory/InquiryModal';
import { LayoutGrid, List, Scale, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';

const ITEMS_PER_PAGE = 6;

export const FactoryDirectoryPage: React.FC = () => {
  const { factories, compareFactoryIds, clearComparison } = useData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [inquiryFactory, setInquiryFactory] = useState<Factory | null>(null);
  const [isCompareOpen, setIsCompareOpen] = useState(searchParams.get('view') === 'compare');

  // Filter state
  const [filters, setFilters] = useState<FilterState>({
    search: searchParams.get('q') || '',
    district: searchParams.get('district') || '',
    type: searchParams.get('type') || '',
    verifiedOnly: searchParams.get('verified') === 'true',
    maxMoq: 10000,
    certifications: [],
    sortBy: 'featured'
  });

  // Sync state if search params change
  useEffect(() => {
    const q = searchParams.get('q');
    const d = searchParams.get('district');
    const t = searchParams.get('type');
    if (q !== null || d !== null || t !== null) {
      setFilters(prev => ({
        ...prev,
        search: q || '',
        district: d || '',
        type: t || ''
      }));
    }
  }, [searchParams]);

  const handleResetFilters = () => {
    setFilters({
      search: '',
      district: '',
      type: '',
      verifiedOnly: false,
      maxMoq: 10000,
      certifications: [],
      sortBy: 'featured'
    });
    setSearchParams({});
    setCurrentPage(1);
  };

  // Filter & Sort Logic (exclude unsubmitted drafts & rejected profiles from public directory)
  const filteredFactories = useMemo(() => {
    return factories.filter(f => {
      if (f.verificationStatus === 'draft' || f.verificationStatus === 'rejected') {
        return false;
      }
      // Search
      if (filters.search) {
        const query = filters.search.toLowerCase();
        const matchesName = f.name.toLowerCase().includes(query);
        const matchesDesc = f.description.toLowerCase().includes(query);
        const matchesDistrict = f.district.toLowerCase().includes(query);
        const matchesTypes = f.manufacturingTypes.some(t => t.toLowerCase().includes(query));
        const matchesCaps = f.capabilities.some(c => c.productCategory.toLowerCase().includes(query));
        const matchesMachines = f.machinery.some(m => m.machineType.toLowerCase().includes(query));
        if (!matchesName && !matchesDesc && !matchesDistrict && !matchesTypes && !matchesCaps && !matchesMachines) {
          return false;
        }
      }

      // District
      if (filters.district && f.district.toLowerCase() !== filters.district.toLowerCase()) {
        return false;
      }

      // Manufacturing Type
      if (filters.type && !f.manufacturingTypes.includes(filters.type as any)) {
        return false;
      }

      // Verified
      if (filters.verifiedOnly && f.verificationStatus !== 'verified') {
        return false;
      }

      // MOQ
      if (filters.maxMoq < 10000) {
        const minFactoryMoq = f.capabilities.length > 0
          ? Math.min(...f.capabilities.map(c => c.minimumOrderQuantity))
          : 0;
        if (minFactoryMoq > filters.maxMoq) {
          return false;
        }
      }

      // Certifications
      if (filters.certifications.length > 0) {
        const hasAllCerts = filters.certifications.every(c => 
          f.certifications.some(fc => fc.certificationType === c)
        );
        if (!hasAllCerts) return false;
      }

      return true;
    }).sort((a, b) => {
      if (filters.sortBy === 'capacity_desc') {
        const capA = a.capabilities.reduce((s, c) => s + c.monthlyCapacity, 0);
        const capB = b.capabilities.reduce((s, c) => s + c.monthlyCapacity, 0);
        return capB - capA;
      }
      if (filters.sortBy === 'moq_asc') {
        const moqA = a.capabilities.length > 0 ? Math.min(...a.capabilities.map(c => c.minimumOrderQuantity)) : Number.MAX_SAFE_INTEGER;
        const moqB = b.capabilities.length > 0 ? Math.min(...b.capabilities.map(c => c.minimumOrderQuantity)) : Number.MAX_SAFE_INTEGER;
        return moqA - moqB;
      }
      if (filters.sortBy === 'score_desc') {
        return b.complianceScore - a.complianceScore;
      }
      if (filters.sortBy === 'name_asc') {
        return a.name.localeCompare(b.name);
      }
      return 0; // featured default
    });
  }, [factories, filters]);

  // Pagination
  const totalPages = Math.ceil(filteredFactories.length / ITEMS_PER_PAGE);
  const paginatedFactories = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredFactories.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredFactories, currentPage]);

  return (
    <div className="bg-surface-muted min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Breadcrumb & Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
            <span>Home</span>
            <span>/</span>
            <span className="text-gray-900 font-semibold">Factory Directory</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
                Bangladesh Garment Manufacturers
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Search verified apparel factories by machine configuration, monthly capacity, and audit credentials.
              </p>
            </div>

            {/* View Mode & Compare count */}
            <div className="flex items-center gap-3">
              {compareFactoryIds.length > 0 && (
                <button
                  onClick={() => setIsCompareOpen(true)}
                  className="bg-rmg-900 hover:bg-rmg-800 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  <Scale className="w-4 h-4 text-lime-accent" />
                  <span>Compare ({compareFactoryIds.length})</span>
                </button>
              )}

              <div className="flex items-center bg-white rounded-xl border border-gray-200 p-1 shadow-sm">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-lg text-xs transition-colors ${
                    viewMode === 'grid' ? 'bg-rmg-900 text-white' : 'text-gray-500 hover:text-gray-900'
                  }`}
                  aria-label="Grid view"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-lg text-xs transition-colors ${
                    viewMode === 'list' ? 'bg-rmg-900 text-white' : 'text-gray-500 hover:text-gray-900'
                  }`}
                  aria-label="List view"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Filters Sidebar */}
          <div className="lg:col-span-1">
            <FactoryFilters
              filters={filters}
              onChange={f => {
                setFilters(f);
                setCurrentPage(1);
              }}
              onReset={handleResetFilters}
              totalResults={filteredFactories.length}
            />
          </div>

          {/* Results Area */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Quick Status Bar */}
            <div className="bg-white rounded-2xl border border-gray-200/80 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-600 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="font-bold text-gray-900">{filteredFactories.length}</span>
                <span>factories match your criteria</span>
                {filters.district && (
                  <span className="px-2 py-0.5 rounded bg-rmg-100 text-rmg-800 font-semibold">
                    in {filters.district}
                  </span>
                )}
                {filters.type && (
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-semibold">
                    {filters.type}
                  </span>
                )}
              </div>

              <div className="text-gray-400">
                Page {currentPage} of {Math.max(1, totalPages)}
              </div>
            </div>

            {/* Results Grid / List */}
            {filteredFactories.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center space-y-3">
                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto text-gray-400">
                  <LayoutGrid className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-gray-900">No factories match your filter criteria</h3>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  Try clearing some filters, selecting a different district, or searching for broader terms like "Knitwear" or "Denim".
                </p>
                <div className="pt-2">
                  <button
                    onClick={handleResetFilters}
                    className="px-4 py-2 bg-rmg-900 text-white rounded-xl text-xs font-semibold hover:bg-rmg-800 transition-colors"
                  >
                    Reset All Filters
                  </button>
                </div>
              </div>
            ) : (
              <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 gap-6' : 'space-y-4'}>
                {paginatedFactories.map(factory => (
                  <FactoryCard
                    key={factory.id}
                    factory={factory}
                    viewMode={viewMode}
                    onInquire={f => setInquiryFactory(f)}
                  />
                ))}
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="bg-white rounded-2xl border border-gray-200 p-4 flex items-center justify-between text-xs shadow-sm">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-2 rounded-xl border border-gray-200 font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <div className="flex items-center gap-1.5">
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <button
                      key={i + 1}
                      onClick={() => setCurrentPage(i + 1)}
                      className={`w-8 h-8 rounded-lg font-bold transition-colors ${
                        currentPage === i + 1
                          ? 'bg-rmg-900 text-white'
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 rounded-xl border border-gray-200 font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 flex items-center gap-1"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

          </div>

        </div>

      </div>

      {/* Inquiry Modal */}
      <InquiryModal
        isOpen={!!inquiryFactory}
        onClose={() => setInquiryFactory(null)}
        targetFactory={inquiryFactory}
      />

      {/* Compare Modal */}
      <FactoryCompareModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        onInquire={id => {
          const f = factories.find(fac => fac.id === id);
          if (f) setInquiryFactory(f);
        }}
      />
    </div>
  );
};
