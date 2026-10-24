import React from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { Briefcase, MapPin, ArrowRight, DollarSign, Clock } from 'lucide-react';
import { formatCurrency, formatDate } from '../../lib/utils';

export const LatestJobs: React.FC = () => {
  const { jobs } = useData();

  const activeJobs = jobs.filter(j => j.status === 'active').slice(0, 3);

  return (
    <section className="py-16 bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <div>
            <span className="text-xs font-bold text-rmg-800 uppercase tracking-widest block mb-1">
              RMG Talent & Careers
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Latest Industry Openings
            </h2>
            <p className="text-sm text-gray-600 mt-1 max-w-xl">
              Connect leading garment manufacturers with experienced apparel merchandisers, QA specialists, CAD pattern makers, and industrial engineers.
            </p>
          </div>

          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-rmg-800 hover:text-rmg-900 transition-colors group"
          >
            <span>View All Careers</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {activeJobs.map(job => (
            <div
              key={job.id}
              className="bg-surface-muted rounded-2xl p-6 border border-gray-200/80 hover:border-rmg-700 hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-rmg-100 text-rmg-800">
                    {job.department}
                  </span>
                  <span className="text-[10px] text-gray-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Deadline {formatDate(job.deadline)}
                  </span>
                </div>

                <h3 className="font-bold text-base text-gray-900 leading-snug line-clamp-2">
                  {job.title}
                </h3>

                <div className="text-xs font-semibold text-gray-700 mt-1">
                  {job.companyName}
                </div>

                <div className="flex items-center gap-1 text-xs text-gray-500 mt-2">
                  <MapPin className="w-3.5 h-3.5 text-rmg-700 shrink-0" />
                  <span className="truncate">{job.location}</span>
                </div>

                <p className="text-xs text-gray-600 mt-3 line-clamp-2 leading-relaxed">
                  {job.description}
                </p>

                {job.salaryMin && job.salaryMax && (
                  <div className="mt-3 text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg inline-block">
                    {formatCurrency(job.salaryMin, job.currency)} - {formatCurrency(job.salaryMax, job.currency)} / mo
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-gray-200 flex items-center justify-between">
                <span className="text-[11px] text-gray-500 font-medium">
                  Exp: {job.experienceRequired}
                </span>
                <Link
                  to={`/jobs?id=${job.id}`}
                  className="px-3.5 py-1.5 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold text-xs transition-colors flex items-center gap-1"
                >
                  <span>Apply Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
