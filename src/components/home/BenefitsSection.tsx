import React from 'react';
import { Check, Shield, Globe2, BarChart3, Zap, Lock } from 'lucide-react';

export const BenefitsSection: React.FC = () => {
  return (
    <section className="py-16 bg-rmg-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold text-lime-accent uppercase tracking-widest block mb-1">
            Ecosystem Value Proposition
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Why the RMG Industry Connects on Loomatrix
          </h2>
          <p className="text-sm text-rmg-200 mt-2">
            Engineered to overcome compliance opacity, middleman fragmentation, and slow quotation cycles.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Buyers Box */}
          <div className="bg-rmg-950/70 rounded-3xl p-8 border border-rmg-800 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-lime-accent text-rmg-900 flex items-center justify-center font-bold">
                <Globe2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">For International Buyers</h3>
                <p className="text-xs text-rmg-200">Retailers, Importers & Buying Houses</p>
              </div>
            </div>

            <ul className="space-y-4 text-xs text-rmg-100">
              <li className="flex items-start gap-3">
                <div className="p-1 rounded-full bg-lime-accent/20 text-lime-accent shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5" />
                </div>
                <div>
                  <strong className="text-white block text-sm">Eliminate Unauthorized Sub-Contracting</strong>
                  Verify physical factory machine lists, worker counts, and line capacities before initiating tech-pack discussions.
                </div>
              </li>

              <li className="flex items-start gap-3">
                <div className="p-1 rounded-full bg-lime-accent/20 text-lime-accent shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5" />
                </div>
                <div>
                  <strong className="text-white block text-sm">Audit-Backed ESG Compliance</strong>
                  Filter exclusively by amfori BSCI Grade A, LEED Platinum, OEKO-TEX Standard 100, and HIGG Index documentation.
                </div>
              </li>

              <li className="flex items-start gap-3">
                <div className="p-1 rounded-full bg-lime-accent/20 text-lime-accent shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5" />
                </div>
                <div>
                  <strong className="text-white block text-sm">Confidential RFQ Bidding</strong>
                  Distribute quotation requests with customizable target price and delivery requirements strictly to verified manufacturers.
                </div>
              </li>
            </ul>
          </div>

          {/* Manufacturers Box */}
          <div className="bg-rmg-950/70 rounded-3xl p-8 border border-rmg-800 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rmg-800 text-lime-accent flex items-center justify-center font-bold border border-rmg-700">
                <Zap className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">For Garment Manufacturers</h3>
                <p className="text-xs text-rmg-200">Factory Owners, Managing Directors & Merchandisers</p>
              </div>
            </div>

            <ul className="space-y-4 text-xs text-rmg-100">
              <li className="flex items-start gap-3">
                <div className="p-1 rounded-full bg-lime-accent/20 text-lime-accent shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5" />
                </div>
                <div>
                  <strong className="text-white block text-sm">Global Direct Buyer Exposure</strong>
                  Present your factory’s specialized investments in automation, CAD pattern grading, and green washing technology to active buyers.
                </div>
              </li>

              <li className="flex items-start gap-3">
                <div className="p-1 rounded-full bg-lime-accent/20 text-lime-accent shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5" />
                </div>
                <div>
                  <strong className="text-white block text-sm">Targeted RFQs in Your Niche</strong>
                  Stop sifting through irrelevant trade leads. Receive RFQs matching your exact line capacity, MOQ, and product categories.
                </div>
              </li>

              <li className="flex items-start gap-3">
                <div className="p-1 rounded-full bg-lime-accent/20 text-lime-accent shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5" />
                </div>
                <div>
                  <strong className="text-white block text-sm">Integrated Upstream Supply Chain</strong>
                  Source fabrics, yarns, trims, and testing lab certification directly through verified Bangladeshi suppliers.
                </div>
              </li>
            </ul>
          </div>

        </div>

      </div>
    </section>
  );
};
