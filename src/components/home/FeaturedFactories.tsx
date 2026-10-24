import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { FactoryCard } from '../factory/FactoryCard';
import { InquiryModal } from '../factory/InquiryModal';
import { Factory } from '../../types';
import { ArrowRight, ShieldCheck } from 'lucide-react';

export const FeaturedFactories: React.FC = () => {
  const { factories } = useData();
  const [inquiryFactory, setInquiryFactory] = useState<Factory | null>(null);

  // Show top verified factories
  const featured = factories
    .filter(f => f.verificationStatus === 'verified')
    .slice(0, 3);

  return (
    <section className="py-16 bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase tracking-widest mb-1">
              <ShieldCheck className="w-4 h-4" />
              <span>Verified Manufacturer Showcase</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Featured Export Garment Manufacturers
            </h2>
            <p className="text-sm text-gray-600 mt-1 max-w-xl">
              Audited facilities with verified certifications (LEED Platinum, BSCI Grade A, WRAP, GOTS) and transparent capacity data.
            </p>
          </div>

          <Link
            to="/factories"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-rmg-800 hover:text-rmg-900 transition-colors group"
          >
            <span>Browse All {factories.length} Factories</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* 3 Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featured.map(factory => (
            <FactoryCard
              key={factory.id}
              factory={factory}
              viewMode="grid"
              onInquire={f => setInquiryFactory(f)}
            />
          ))}
        </div>

      </div>

      <InquiryModal
        isOpen={!!inquiryFactory}
        onClose={() => setInquiryFactory(null)}
        targetFactory={inquiryFactory}
      />
    </section>
  );
};
