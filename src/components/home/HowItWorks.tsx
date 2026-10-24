import React, { useState } from 'react';
import { Search, ShieldCheck, Send, Building2, FileCheck, DollarSign } from 'lucide-react';

export const HowItWorks: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'buyers' | 'manufacturers'>('buyers');

  const buyerSteps = [
    {
      num: '01',
      title: 'Targeted Discovery',
      description: 'Search Bangladesh apparel makers by specific product types, machinery gauges, line capacities, and EPZ industrial zones.',
      icon: Search
    },
    {
      num: '02',
      title: 'Evidence-Based Evaluation',
      description: 'Examine documented audit reports (amfori BSCI, GOTS, LEED, WRAP) and verified machinery lists rather than generic sales brochures.',
      icon: ShieldCheck
    },
    {
      num: '03',
      title: 'Direct RFQ & Inquiry',
      description: 'Submit confidential RFQs or message factory leadership directly to receive FOB price quotations and confirm sampling slots.',
      icon: Send
    }
  ];

  const manufacturerSteps = [
    {
      num: '01',
      title: 'Build Verified Profile',
      description: 'List your factory’s sewing machines, knitting capability, monthly capacity, minimum order quantities (MOQ), and worker counts.',
      icon: Building2
    },
    {
      num: '02',
      title: 'Undergo Audit Review',
      description: 'Upload valid audit certificates and factory documentation to earn the recognized "Verified Profile" badge for buyer trust.',
      icon: FileCheck
    },
    {
      num: '03',
      title: 'Win Global Inquiries',
      description: 'Receive targeted RFQs from European, North American, and Asian brands and submit competitive quotations directly.',
      icon: DollarSign
    }
  ];

  const steps = activeTab === 'buyers' ? buyerSteps : manufacturerSteps;

  return (
    <section className="py-16 bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold text-rmg-800 uppercase tracking-widest block mb-1">
            Streamlined Supply Chain
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            How Loomatrix Simplifies RMG Sourcing
          </h2>
          <p className="text-sm text-gray-600 mt-2">
            A transparent digital business network designed to replace fragmented directories with structured, verifiable trade connections.
          </p>

          {/* Toggle Tabs */}
          <div className="inline-flex p-1 bg-surface-muted rounded-xl border border-gray-200 mt-6">
            <button
              onClick={() => setActiveTab('buyers')}
              className={`px-5 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'buyers'
                  ? 'bg-rmg-900 text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              For Global Buyers & Brands
            </button>
            <button
              onClick={() => setActiveTab('manufacturers')}
              className={`px-5 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'manufacturers'
                  ? 'bg-rmg-900 text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              For Bangladesh Manufacturers
            </button>
          </div>
        </div>

        {/* 3 Step Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div 
                key={idx}
                className="bg-surface-muted rounded-2xl p-6 border border-gray-200/80 relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-black font-mono px-2.5 py-1 rounded-md bg-rmg-100 text-rmg-900">
                      STEP {step.num}
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center text-rmg-800">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-gray-900 mb-2">
                    {step.title}
                  </h3>

                  <p className="text-xs text-gray-600 leading-relaxed">
                    {step.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-gray-200/60 text-[11px] font-semibold text-rmg-800 flex items-center gap-1">
                  <span>Standardized workflow</span>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
