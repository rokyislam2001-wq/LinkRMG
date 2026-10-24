import React from 'react';
import { Modal } from '../common/Modal';
import { useData } from '../../context/DataContext';
import { VerificationBadge, ComplianceScoreBadge } from '../common/Badge';
import { X, Check, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface FactoryCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInquire: (factoryId: string) => void;
}

export const FactoryCompareModal: React.FC<FactoryCompareModalProps> = ({
  isOpen,
  onClose,
  onInquire
}) => {
  const { factories, compareFactoryIds, toggleCompareFactory, clearComparison } = useData();

  const selectedFactories = factories.filter(f => compareFactoryIds.includes(f.id));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Side-by-Side Factory Comparison"
      description={`Comparing ${selectedFactories.length} garment manufacturers against key capacity and audit metrics.`}
      maxWidth="4xl"
    >
      {selectedFactories.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 text-sm">No factories selected for comparison.</p>
          <p className="text-gray-400 text-xs mt-1">Check the "Compare" box on any factory card in the directory to compare specifications.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="flex justify-end mb-3">
            <button
              onClick={clearComparison}
              className="text-xs text-rose-600 hover:text-rose-700 font-semibold"
            >
              Clear Comparison List
            </button>
          </div>

          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="p-3 bg-gray-50 font-bold text-gray-700 w-44 sticky left-0 z-10">
                  Manufacturer
                </th>
                {selectedFactories.map(f => (
                  <th key={f.id} className="p-3 min-w-[200px] align-top bg-white border-l border-gray-100">
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-sm text-gray-900 block">{f.name}</span>
                      <button 
                        onClick={() => toggleCompareFactory(f.id)}
                        className="text-gray-400 hover:text-rose-500"
                        title="Remove"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-[11px] text-gray-500 mt-0.5">{f.district}, Bangladesh</div>
                    <div className="mt-2">
                      <VerificationBadge status={f.verificationStatus} size="sm" />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              <tr>
                <td className="p-3 font-semibold text-gray-600 bg-gray-50 sticky left-0">
                  Compliance Audit Score
                </td>
                {selectedFactories.map(f => (
                  <td key={f.id} className="p-3 border-l border-gray-100">
                    <ComplianceScoreBadge score={f.complianceScore} />
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-3 font-semibold text-gray-600 bg-gray-50 sticky left-0">
                  Primary Specializations
                </td>
                {selectedFactories.map(f => (
                  <td key={f.id} className="p-3 border-l border-gray-100">
                    <div className="flex flex-wrap gap-1">
                      {f.manufacturingTypes.map(t => (
                        <span key={t} className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 text-[10px]">
                          {t}
                        </span>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-3 font-semibold text-gray-600 bg-gray-50 sticky left-0">
                  Monthly Capacity (Total)
                </td>
                {selectedFactories.map(f => {
                  const cap = f.capabilities.reduce((s, c) => s + c.monthlyCapacity, 0);
                  return (
                    <td key={f.id} className="p-3 border-l border-gray-100 font-bold text-gray-900">
                      {cap.toLocaleString()} pcs / month
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-3 font-semibold text-gray-600 bg-gray-50 sticky left-0">
                  Min. Order Quantity (MOQ)
                </td>
                {selectedFactories.map(f => {
                  const minMoq = Math.min(...f.capabilities.map(c => c.minimumOrderQuantity));
                  return (
                    <td key={f.id} className="p-3 border-l border-gray-100 text-gray-800">
                      {minMoq.toLocaleString()} pcs
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-3 font-semibold text-gray-600 bg-gray-50 sticky left-0">
                  Machinery Units
                </td>
                {selectedFactories.map(f => {
                  const machines = f.machinery.reduce((s, m) => s + m.quantity, 0);
                  return (
                    <td key={f.id} className="p-3 border-l border-gray-100">
                      <span className="font-bold text-gray-900">{machines} units</span>
                      <div className="text-[10px] text-gray-500 mt-0.5 line-clamp-2">
                        {f.machinery.map(m => m.machineType).join(', ')}
                      </div>
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-3 font-semibold text-gray-600 bg-gray-50 sticky left-0">
                  Active Certifications
                </td>
                {selectedFactories.map(f => (
                  <td key={f.id} className="p-3 border-l border-gray-100">
                    <div className="flex flex-col gap-1">
                      {f.certifications.map(c => (
                        <span key={c.id} className="inline-flex items-center gap-1 text-[11px] text-emerald-800 font-medium">
                          <Check className="w-3 h-3 text-emerald-600" />
                          {c.certificationType}
                        </span>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-3 font-semibold text-gray-600 bg-gray-50 sticky left-0">
                  Workforce & Est. Year
                </td>
                {selectedFactories.map(f => (
                  <td key={f.id} className="p-3 border-l border-gray-100 text-gray-700">
                    <div>{f.totalWorkers.toLocaleString()} workers</div>
                    <div className="text-[10px] text-gray-500">Established {f.yearEstablished}</div>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-3 font-semibold text-gray-600 bg-gray-50 sticky left-0">
                  Action
                </td>
                {selectedFactories.map(f => (
                  <td key={f.id} className="p-3 border-l border-gray-100">
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() => {
                          onClose();
                          onInquire(f.id);
                        }}
                        className="w-full py-1.5 px-2 text-center rounded-lg bg-rmg-800 text-white font-semibold hover:bg-rmg-700 transition-colors"
                      >
                        Inquire
                      </button>
                      <Link
                        to={`/factories/${f.slug}`}
                        onClick={onClose}
                        className="w-full py-1.5 px-2 text-center rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                      >
                        Full Profile
                      </Link>
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
};
