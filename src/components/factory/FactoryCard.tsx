import React from 'react';
import { Link } from 'react-router-dom';
import { Factory } from '../../types';
import { VerificationBadge, ComplianceScoreBadge } from '../common/Badge';
import { MapPin, Users, Calendar, ArrowRight, Heart, Scale, Cpu, Box } from 'lucide-react';
import { useData } from '../../context/DataContext';

interface FactoryCardProps {
  factory: Factory;
  viewMode?: 'grid' | 'list';
  onInquire?: (factory: Factory) => void;
}

export const FactoryCard: React.FC<FactoryCardProps> = ({
  factory,
  viewMode = 'grid',
  onInquire
}) => {
  const { savedFactoryIds, toggleSaveFactory, compareFactoryIds, toggleCompareFactory } = useData();
  const isSaved = savedFactoryIds.includes(factory.id);
  const isComparing = compareFactoryIds.includes(factory.id);

  // Compute total monthly capacity from capabilities
  const totalCapacity = factory.capabilities.reduce((sum, cap) => sum + cap.monthlyCapacity, 0);
  const minMoq = factory.capabilities.length > 0 
    ? Math.min(...factory.capabilities.map(c => c.minimumOrderQuantity))
    : 1000;
  const totalMachines = factory.machinery.reduce((sum, m) => sum + m.quantity, 0);

  if (viewMode === 'list') {
    return (
      <div className="bg-white rounded-2xl border border-gray-200/80 hover:border-rmg-600 shadow-sm hover:shadow-card-hover transition-all duration-200 overflow-hidden flex flex-col md:flex-row">
        {/* Thumbnail Image */}
        <div className="relative md:w-72 h-52 md:h-auto shrink-0 bg-gray-100 overflow-hidden">
          <img 
            src={factory.coverImage} 
            alt={factory.name} 
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
          />
          <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
            <VerificationBadge status={factory.verificationStatus} size="sm" />
          </div>
          <button
            onClick={() => toggleSaveFactory(factory.id)}
            className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-colors ${
              isSaved ? 'bg-rose-500 text-white' : 'bg-white/80 text-gray-700 hover:bg-white'
            }`}
            aria-label="Save factory"
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 flex-1 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-rmg-100 text-rmg-800">
                  {factory.industrialArea || factory.district}
                </span>
                <ComplianceScoreBadge score={factory.complianceScore} />
              </div>
              <span className="text-xs text-gray-500 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                Est. {factory.yearEstablished}
              </span>
            </div>

            <Link to={`/factories/${factory.slug}`}>
              <h3 className="text-lg font-bold text-gray-900 hover:text-rmg-800 transition-colors">
                {factory.name}
              </h3>
            </Link>

            <p className="text-xs text-gray-500 mt-1 line-clamp-2">
              {factory.description}
            </p>

            {/* Tags */}
            <div className="flex flex-wrap gap-1.5 mt-3">
              {factory.manufacturingTypes.map(t => (
                <span key={t} className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-700">
                  {t}
                </span>
              ))}
              {factory.certifications.slice(0, 3).map(c => (
                <span key={c.id} className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {c.certificationType}
                </span>
              ))}
            </div>
          </div>

          {/* Metrics & Actions */}
          <div className="mt-5 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-6 text-xs text-gray-600">
              <div>
                <span className="block text-gray-400 text-[10px] uppercase font-bold">Monthly Capacity</span>
                <span className="font-bold text-gray-900 text-sm">{totalCapacity.toLocaleString()} pcs</span>
              </div>
              <div>
                <span className="block text-gray-400 text-[10px] uppercase font-bold">Min MOQ</span>
                <span className="font-bold text-gray-900 text-sm">{minMoq.toLocaleString()} pcs</span>
              </div>
              <div>
                <span className="block text-gray-400 text-[10px] uppercase font-bold">Machinery</span>
                <span className="font-bold text-gray-900 text-sm">{totalMachines} units</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer select-none mr-2">
                <input 
                  type="checkbox" 
                  checked={isComparing} 
                  onChange={() => toggleCompareFactory(factory.id)}
                  className="rounded text-rmg-800 focus:ring-rmg-700 w-3.5 h-3.5"
                />
                <span>Compare</span>
              </label>

              {onInquire && (
                <button
                  onClick={() => onInquire(factory)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-rmg-100 text-rmg-800 hover:bg-rmg-200 transition-colors"
                >
                  Send Inquiry
                </button>
              )}

              <Link
                to={`/factories/${factory.slug}`}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-rmg-900 text-white hover:bg-rmg-800 transition-colors flex items-center gap-1"
              >
                <span>View Profile</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Grid View
  return (
    <div className="bg-white rounded-2xl border border-gray-200/80 hover:border-rmg-600 shadow-sm hover:shadow-card-hover transition-all duration-200 overflow-hidden flex flex-col group">
      {/* Cover Image */}
      <div className="relative h-48 bg-gray-100 overflow-hidden">
        <img 
          src={factory.coverImage} 
          alt={factory.name} 
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60" />

        <div className="absolute top-3 left-3">
          <VerificationBadge status={factory.verificationStatus} size="sm" />
        </div>

        <button
          onClick={() => toggleSaveFactory(factory.id)}
          className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-colors ${
            isSaved ? 'bg-rose-500 text-white' : 'bg-white/80 text-gray-700 hover:bg-white'
          }`}
          aria-label="Save factory"
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs">
          <span className="flex items-center gap-1 font-medium bg-black/40 backdrop-blur-sm px-2 py-0.5 rounded">
            <MapPin className="w-3 h-3 text-lime-accent" />
            {factory.district}, BD
          </span>
          <ComplianceScoreBadge score={factory.complianceScore} className="bg-black/40 text-white border-white/20" />
        </div>
      </div>

      {/* Body */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <Link to={`/factories/${factory.slug}`}>
            <h3 className="font-bold text-gray-900 text-base leading-snug group-hover:text-rmg-800 transition-colors line-clamp-1">
              {factory.name}
            </h3>
          </Link>
          <p className="text-xs text-rmg-800 font-medium mt-0.5 line-clamp-1">
            {factory.tagline || factory.industrialArea}
          </p>

          <p className="text-xs text-gray-500 mt-2 line-clamp-2">
            {factory.description}
          </p>

          {/* Manufacturing type chips */}
          <div className="flex flex-wrap gap-1 mt-3">
            {factory.manufacturingTypes.slice(0, 3).map(type => (
              <span key={type} className="px-2 py-0.5 rounded text-[11px] font-medium bg-surface-muted text-gray-700 border border-gray-100">
                {type}
              </span>
            ))}
            {factory.certifications.slice(0, 2).map(c => (
              <span key={c.id} className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                {c.certificationType}
              </span>
            ))}
          </div>
        </div>

        {/* Facts Row */}
        <div className="mt-4 pt-3 border-t border-gray-100 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="bg-surface-muted p-2 rounded-lg">
            <span className="block text-[10px] text-gray-400 font-semibold uppercase">Capacity</span>
            <strong className="text-gray-900 font-bold">{Math.round(totalCapacity / 1000)}k/mo</strong>
          </div>
          <div className="bg-surface-muted p-2 rounded-lg">
            <span className="block text-[10px] text-gray-400 font-semibold uppercase">MOQ</span>
            <strong className="text-gray-900 font-bold">{minMoq.toLocaleString()}</strong>
          </div>
          <div className="bg-surface-muted p-2 rounded-lg">
            <span className="block text-[10px] text-gray-400 font-semibold uppercase">Machines</span>
            <strong className="text-gray-900 font-bold">{totalMachines}</strong>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
          <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer select-none">
            <input 
              type="checkbox" 
              checked={isComparing} 
              onChange={() => toggleCompareFactory(factory.id)}
              className="rounded text-rmg-800 focus:ring-rmg-700 w-3.5 h-3.5"
            />
            <span className="text-[11px]">Compare</span>
          </label>

          <div className="flex items-center gap-1.5">
            {onInquire && (
              <button
                onClick={() => onInquire(factory)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rmg-50 text-rmg-800 hover:bg-rmg-100 transition-colors"
              >
                Inquire
              </button>
            )}

            <Link
              to={`/factories/${factory.slug}`}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rmg-900 text-white hover:bg-rmg-800 transition-colors flex items-center gap-1"
            >
              <span>Profile</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
