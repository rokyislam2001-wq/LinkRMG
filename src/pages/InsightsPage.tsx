import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { IndustryInsight } from '../types';
import { Modal } from '../components/common/Modal';
import { 
  TrendingUp, 
  Calendar, 
  Clock, 
  BookOpen, 
  ExternalLink, 
  Award, 
  ShieldCheck, 
  FileText,
  Search
} from 'lucide-react';
import { formatDate } from '../lib/utils';

export const InsightsPage: React.FC = () => {
  const { } = useData();
  const [selectedInsight, setSelectedInsight] = useState<IndustryInsight | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Storage insights
  const insights: IndustryInsight[] = [
    {
      id: 'ins-1',
      title: 'Bangladesh Crosses 200 LEED Certified Green RMG Factories Milestone',
      category: 'Sustainability & ESG',
      summary: 'With 73 Platinum and 115 Gold certified factories, Bangladesh solidifies its global position as the world leader in environmentally compliant apparel manufacturing.',
      content: 'According to the United States Green Building Council (USGBC) and the Bangladesh Garment Manufacturers and Exporters Association (BGMEA), Bangladesh now houses the highest concentration of eco-friendly textile and apparel factories worldwide. These facilities reduce water consumption by 40-50% and energy use by up to 35% compared to conventional mills, giving international apparel brands reliable carbon-conscious sourcing alternatives.',
      author: 'BGMEA Research Cell',
      source: 'Bangladesh RMG Sustainability Monitor 2026',
      publishedAt: '2026-10-15',
      readTime: '4 min read',
      imageUrl: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'ins-2',
      title: 'LDC Graduation & EU GSP+ Preparedness: Key Action Points for Exporters',
      category: 'Export Trends',
      summary: 'Strategic analysis on how Bangladesh apparel exporters are modernizing value-addition, non-cotton diversification, and digital supply chain transparency ahead of tariff transition.',
      content: 'As Bangladesh prepares for its official transition from Least Developed Country (LDC) status, industry leaders are focusing on high-value synthetics, sportswear, outerwear, and automated supply chains. Achieving compliance with the EU GSP+ framework necessitates strict enforcement of international labor standards, environmental due diligence, and digital traceability across every link in the supply chain.',
      author: 'Dr. Shahabuddin Faruk',
      source: 'Centre for Policy Dialogue (CPD) Trade Digest',
      publishedAt: '2026-09-28',
      readTime: '6 min read',
      imageUrl: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'ins-3',
      title: 'Digitalization of RMG Supply Chains: Why Factory Intelligence Matters',
      category: 'Automation & Tech',
      summary: 'Why international sourcing directors are replacing static company directories with verified machinery, capacity, and real-time production capability platforms.',
      content: 'Global apparel sourcing has evolved beyond brand names and brochures. Modern buyers require verifiable proof of machinery gauge, line capacity, operational audits, and direct communication with tier-1 and tier-2 manufacturers. Platforms like Loomatrix provide the transparency and verified documentation needed to reduce lead times and avoid compliance bottlenecks.',
      author: 'TechTextil Analysis Team',
      source: 'Apparel Industrial Engineering Review',
      publishedAt: '2026-10-02',
      readTime: '5 min read',
      imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'ins-4',
      title: 'Zero Liquid Discharge (ZLD) Adoption in Narayanganj & Gazipur Dyeing Units',
      category: 'Compliance & Standards',
      summary: 'Department of Environment regulations mandate modern biological effluent treatment and closed-loop water recovery for wet processing units.',
      content: 'Major dyeing and washing clusters in Kanchpur, Narayanganj, and Konabari are accelerating ZLD implementation. The circular recovery of process water prevents groundwater depletion while enabling denim mills to hit the stringent E-Score benchmarks required by European retailers.',
      author: 'Engr. M. Kabir',
      source: 'Bangladesh Textile Today',
      publishedAt: '2026-08-20',
      readTime: '5 min read',
      imageUrl: 'https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?auto=format&fit=crop&w=800&q=80'
    }
  ];

  const categories = ['All', 'Export Trends', 'Sustainability & ESG', 'Automation & Tech', 'Compliance & Standards'];

  const filtered = insights.filter(i => {
    if (selectedCategory !== 'All' && i.category !== selectedCategory) return false;
    if (searchQuery && !i.title.toLowerCase().includes(searchQuery.toLowerCase()) && !i.summary.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    return true;
  });

  return (
    <div className="bg-surface-muted min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
            <span>Home</span>
            <span>/</span>
            <span className="text-gray-900 font-semibold">Industry Insights</span>
          </div>

          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
            Bangladesh RMG Market Intelligence & Compliance
          </h1>
          <p className="text-sm text-gray-600 mt-1 max-w-2xl">
            Sourced trade analysis, environmental ESG milestones, automation research, and regulatory briefings for apparel decision-makers.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm mb-8 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map(c => (
              <button
                key={c}
                onClick={() => setSelectedCategory(c)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  selectedCategory === c
                    ? 'bg-rmg-900 text-white'
                    : 'bg-surface-muted text-gray-600 hover:bg-gray-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="relative w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search reports & news..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
            />
          </div>
        </div>

        {/* Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(item => (
            <div
              key={item.id}
              onClick={() => setSelectedInsight(item)}
              className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-card-hover hover:border-rmg-700 transition-all duration-200 flex flex-col justify-between cursor-pointer group"
            >
              <div>
                <div className="h-48 overflow-hidden bg-gray-100 relative">
                  <img 
                    src={item.imageUrl} 
                    alt={item.title} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-3 left-3 bg-rmg-900/90 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-md backdrop-blur-sm">
                    {item.category}
                  </span>
                </div>

                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-gray-400">
                    <span>{formatDate(item.publishedAt)}</span>
                    <span>{item.readTime}</span>
                  </div>

                  <h3 className="text-base font-bold text-gray-900 group-hover:text-rmg-800 transition-colors leading-snug">
                    {item.title}
                  </h3>

                  <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">
                    {item.summary}
                  </p>
                </div>
              </div>

              <div className="p-5 pt-0 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500 mt-2">
                <span className="text-[11px] font-medium">{item.source}</span>
                <span className="text-rmg-800 font-bold group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                  Read Report →
                </span>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* Detail Modal */}
      <Modal
        isOpen={!!selectedInsight}
        onClose={() => setSelectedInsight(null)}
        title={selectedInsight?.title || 'Insight Report'}
        description={`Published by ${selectedInsight?.author} (${selectedInsight?.source}) • ${selectedInsight ? formatDate(selectedInsight.publishedAt) : ''}`}
        maxWidth="2xl"
      >
        {selectedInsight && (
          <div className="space-y-4 text-xs text-gray-700 leading-relaxed">
            <div className="h-56 rounded-xl overflow-hidden">
              <img 
                src={selectedInsight.imageUrl} 
                alt={selectedInsight.title} 
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 font-medium">
              <strong>Executive Summary:</strong> {selectedInsight.summary}
            </div>

            <div className="text-sm space-y-3 pt-2">
              <p>{selectedInsight.content}</p>
              <p>
                Loomatrix regularly monitors verified audit reports and trade circulars to provide authentic supply chain intelligence for foreign investors and domestic garment producers.
              </p>
            </div>

            <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
              <span>Source Documentation: {selectedInsight.source}</span>
              <button
                onClick={() => setSelectedInsight(null)}
                className="px-4 py-2 bg-rmg-900 text-white rounded-xl font-bold text-xs hover:bg-rmg-800"
              >
                Close Report
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
