import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export const CategoryGrid: React.FC = () => {
  const categories = [
    {
      title: 'Knitwear & Basics',
      description: 'Single jersey T-shirts, pique polo shirts, hoodies, fleece sweatshirts.',
      icon: '👕',
      href: '/factories?type=Knitwear',
      stats: '1.2M pcs/mo capacity'
    },
    {
      title: 'Woven & Denim',
      description: 'Formal dress shirts, casual chinos, 5-pocket denim jeans, heavy wash trousers.',
      icon: '👖',
      href: '/factories?type=Denim',
      stats: '850k pcs/mo capacity'
    },
    {
      title: 'Technical Outerwear',
      description: 'Down & synthetic puffer coats, seam-sealed rainwear, ski jackets.',
      icon: '🧥',
      href: '/factories?type=Outerwear',
      stats: '450k pcs/mo capacity'
    },
    {
      title: 'Sweaters & Knitwear',
      description: '3GG-14GG computerized jacquard, cardigans, fine merino & cashmere blends.',
      icon: '🧶',
      href: '/factories?type=Sweater',
      stats: '380k pcs/mo capacity'
    },
    {
      title: 'Activewear & Sportswear',
      description: 'Seamless yoga leggings, 4-needle flatlock tops, moisture-wicking jerseys.',
      icon: '🏃',
      href: '/factories?type=Sportswear',
      stats: '250k pcs/mo capacity'
    },
    {
      title: 'Fabric & Yarn Mills',
      description: 'GOTS organic cotton yarns, BCI ring spun yarn, reactive piece-dyed fabrics.',
      icon: '🧵',
      href: '/suppliers?cat=Fabric+%26+Yarn',
      stats: 'Tier-2 raw materials'
    },
    {
      title: 'Zippers, Buttons & Trims',
      description: 'Antique brass zippers, recycled ocean resin buttons, heat transfer care labels.',
      icon: '🪡',
      href: '/suppliers?cat=Buttons+%26+Zippers+(Accessories)',
      stats: 'Fast lead times'
    },
    {
      title: 'Testing & Compliance Labs',
      description: 'ISO/IEC 17025 accredited physical & chemical testing, factory pre-final audits.',
      icon: '🔬',
      href: '/suppliers?cat=Testing+Laboratories',
      stats: 'Independent quality checks'
    }
  ];

  return (
    <section className="py-16 bg-surface-muted">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <div>
            <span className="text-xs font-bold text-rmg-800 uppercase tracking-widest block mb-1">
              Manufacturing & Supply Directory
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Explore by Product Capability & Process
            </h2>
            <p className="text-sm text-gray-600 mt-1 max-w-xl">
              Pinpoint manufacturers with specialized production lines, machinery gauges, and material sourcing.
            </p>
          </div>

          <Link
            to="/factories"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-rmg-800 hover:text-rmg-900 transition-colors group"
          >
            <span>View Full Directory</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((cat, idx) => (
            <Link
              key={idx}
              to={cat.href}
              className="bg-white rounded-2xl p-5 border border-gray-200/80 hover:border-rmg-700 shadow-sm hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between group"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-rmg-50 text-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  {cat.icon}
                </div>
                <h3 className="text-base font-bold text-gray-900 group-hover:text-rmg-800 transition-colors">
                  {cat.title}
                </h3>
                <p className="text-xs text-gray-500 mt-1.5 leading-relaxed line-clamp-2">
                  {cat.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                  {cat.stats}
                </span>
                <span className="text-rmg-800 font-bold group-hover:translate-x-1 transition-transform inline-flex items-center">
                  →
                </span>
              </div>
            </Link>
          ))}
        </div>

      </div>
    </section>
  );
};
