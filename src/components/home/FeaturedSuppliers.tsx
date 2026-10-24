import React from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { VerificationBadge } from '../common/Badge';
import { ArrowRight, MapPin, Tag } from 'lucide-react';

export const FeaturedSuppliers: React.FC = () => {
  const { suppliers } = useData();

  const featured = suppliers.slice(0, 4);

  return (
    <section className="py-16 bg-surface-muted border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <div>
            <span className="text-xs font-bold text-rmg-800 uppercase tracking-widest block mb-1">
              Upstream Supply Chain
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Essential RMG Raw Materials & Services
            </h2>
            <p className="text-sm text-gray-600 mt-1 max-w-xl">
              Connect with domestic fabric spinners, trims innovators, automation machinery vendors, and testing laboratories.
            </p>
          </div>

          <Link
            to="/suppliers"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-rmg-800 hover:text-rmg-900 transition-colors group"
          >
            <span>Explore All Suppliers</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.map(s => (
            <div
              key={s.id}
              className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-card-hover hover:border-rmg-700 transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-rmg-100 text-rmg-800 line-clamp-1">
                    {s.category}
                  </span>
                  <VerificationBadge status={s.verificationStatus} size="sm" />
                </div>

                <h3 className="font-bold text-base text-gray-900 leading-snug line-clamp-1">
                  {s.companyName}
                </h3>

                <div className="flex items-center gap-1 text-xs text-gray-500 mt-1 mb-2">
                  <MapPin className="w-3.5 h-3.5 text-rmg-700" />
                  <span>{s.district}, Bangladesh</span>
                </div>

                <p className="text-xs text-gray-600 line-clamp-3 leading-relaxed">
                  {s.description}
                </p>

                {/* Sample product items */}
                {s.products.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <span className="text-[10px] uppercase font-bold text-gray-400 block mb-1">
                      Featured Offerings
                    </span>
                    <ul className="space-y-1 text-xs text-gray-700">
                      {s.products.slice(0, 2).map(p => (
                        <li key={p.id} className="flex items-center gap-1.5 truncate">
                          <Tag className="w-3 h-3 text-rmg-700 shrink-0" />
                          <span className="truncate">{p.productName}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between">
                <Link
                  to={`/suppliers?id=${s.id}`}
                  className="w-full py-2 text-center rounded-xl bg-surface-muted hover:bg-rmg-50 text-rmg-800 font-bold text-xs transition-colors"
                >
                  Contact Supplier →
                </Link>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
