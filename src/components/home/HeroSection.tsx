import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight, ShieldCheck, CheckCircle2, Factory as FactoryIcon, Sparkles } from 'lucide-react';
import { useData } from '../../context/DataContext';

export const HeroSection: React.FC = () => {
  const navigate = useNavigate();
  const { factories } = useData();

  const [searchQuery, setSearchQuery] = useState('');
  const [district, setDistrict] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery) params.append('q', searchQuery);
    if (district) params.append('district', district);
    navigate(`/factories?${params.toString()}`);
  };

  const handleTagClick = (tag: string) => {
    navigate(`/factories?q=${encodeURIComponent(tag)}`);
  };

  const totalCapacity = factories.reduce((acc, f) => 
    acc + f.capabilities.reduce((sum, c) => sum + c.monthlyCapacity, 0), 0
  );

  return (
    <section className="relative bg-rmg-900 text-white overflow-hidden pt-12 pb-20 border-b border-rmg-800">
      {/* Background ambient lighting */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-rmg-800/40 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-80 h-80 bg-lime-accent/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column: Headline, Copy, Sourcing Search */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-rmg-800/80 border border-rmg-700 text-xs font-semibold text-lime-accent">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Bangladesh RMG Sourcing & Supply Chain Ecosystem</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              Discover Bangladesh's RMG Industry <span className="text-lime-accent">in One Place.</span>
            </h1>

            <p className="text-base sm:text-lg text-rmg-100/90 max-w-2xl leading-relaxed">
              Connect directly with verified garment manufacturers, international buyers, fabric mills, trims vendors, and RMG professionals across Gazipur, Narayanganj, Savar, and Chattogram.
            </p>

            {/* Sourcing Search Box */}
            <form onSubmit={handleSearch} className="bg-white rounded-2xl p-2.5 sm:p-3 shadow-2xl border border-white/20">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-6 relative">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Product or process (e.g. Denim Jeans, Polo)"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-rmg-800"
                  />
                </div>

                <div className="sm:col-span-3">
                  <select
                    value={district}
                    onChange={e => setDistrict(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-rmg-800 bg-white"
                  >
                    <option value="">All Districts</option>
                    <option value="Gazipur">Gazipur</option>
                    <option value="Narayanganj">Narayanganj</option>
                    <option value="Dhaka">Dhaka / DEPZ</option>
                    <option value="Chattogram">Chattogram</option>
                    <option value="Mymensingh">Mymensingh</option>
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className="w-full h-full py-2.5 px-4 bg-rmg-800 hover:bg-rmg-700 text-white font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <span>Search</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </form>

            {/* Quick Filter Tags */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="text-rmg-300 font-medium">Trending:</span>
              {['Knitwear', 'Denim Jeans', 'Organic Cotton', 'Puffer Jackets', 'LEED Platinum', 'Activewear'].map(tag => (
                <button
                  key={tag}
                  onClick={() => handleTagClick(tag)}
                  className="px-2.5 py-1 rounded-full bg-rmg-800/70 hover:bg-rmg-700 text-rmg-100 hover:text-white border border-rmg-700 transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-4">
              <button
                onClick={() => navigate('/factories')}
                className="px-6 py-3.5 bg-lime-accent text-rmg-950 font-extrabold rounded-xl text-sm hover:bg-lime-soft transition-all shadow-md flex items-center gap-2"
              >
                <span>Explore Factories</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => navigate('/factories/register')}
                className="px-6 py-3.5 bg-rmg-800/80 hover:bg-rmg-800 text-white font-semibold rounded-xl text-sm border border-rmg-700 transition-all flex items-center gap-2"
              >
                <FactoryIcon className="w-4 h-4 text-lime-accent" />
                <span>Factory Registration</span>
              </button>
            </div>
          </div>

          {/* Right Column: Hero Visual Card with Realistic Factory Intelligence */}
          <div className="lg:col-span-5 relative">
            <div className="bg-white rounded-3xl p-6 shadow-2xl border border-white/10 text-gray-900 transform lg:rotate-1 hover:rotate-0 transition-transform duration-300">
              
              {/* Card Header Photo */}
              <div className="relative h-48 rounded-2xl overflow-hidden bg-gray-900 mb-5">
                <img 
                  src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=800&q=80" 
                  alt="Garment sewing line" 
                  className="w-full h-full object-cover opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-lime-accent mb-0.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Verified Facility Snapshot
                  </div>
                  <h3 className="font-extrabold text-base">Konabari Knitwear Manufacturing Hub</h3>
                </div>
              </div>

              {/* Data Metrics Grid */}
              <div className="grid grid-cols-3 gap-2.5 text-center mb-5">
                <div className="bg-surface-muted p-2.5 rounded-xl border border-gray-100">
                  <span className="block text-[10px] text-gray-500 font-bold uppercase tracking-wider">Lines</span>
                  <strong className="text-gray-900 text-sm font-extrabold">24 Lines</strong>
                </div>
                <div className="bg-surface-muted p-2.5 rounded-xl border border-gray-100">
                  <span className="block text-[10px] text-gray-500 font-bold uppercase tracking-wider">Mo. Capacity</span>
                  <strong className="text-gray-900 text-sm font-extrabold">850k pcs</strong>
                </div>
                <div className="bg-surface-muted p-2.5 rounded-xl border border-gray-100">
                  <span className="block text-[10px] text-gray-500 font-bold uppercase tracking-wider">Audit</span>
                  <strong className="text-emerald-700 text-sm font-extrabold">LEED Plat.</strong>
                </div>
              </div>

              {/* Features List */}
              <div className="space-y-2 text-xs text-gray-600 border-t border-gray-100 pt-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Real machine counts (Juki lockstitch, Pegasus overlock)</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Audited environmental & social compliance credentials</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Direct contact with owners & senior merchandisers</span>
                </div>
              </div>

              {/* Floating Note */}
              <div className="mt-4 p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
                <div className="font-semibold">Better sourcing starts with verified facts.</div>
                <span className="font-mono text-[10px] bg-white px-2 py-0.5 rounded text-emerald-800 font-bold">100% Sourced</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
