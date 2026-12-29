import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { VerificationBadge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { SupplierStatusBanner } from '../../components/supplier-wizard/SupplierStatusBanner';
import { SupplierRegistrationService } from '../../lib/supplierRegistrationService';
import { Layers, Plus, Tag, ShieldCheck, Award, Cpu, FileText } from 'lucide-react';
import { formatDate } from '../../lib/utils';

export const SupplierDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { suppliers, addSupplierProduct, inquiries, updateInquiryStatus } = useData();

  // Find supplier owned by user or fallback
  const mySupplier = suppliers.find(s => s.ownerId === (currentUser?.id || 'user-supplier-1')) || suppliers[0];
  const myRegistration = useMemo(
    () => SupplierRegistrationService.getByOwnerId(currentUser?.id || 'user-supplier-1'),
    [currentUser?.id]
  );
  const derivedAdminStatus = myRegistration?.adminStatus || (mySupplier?.verificationStatus === 'verified' ? 'Verified' : mySupplier?.verificationStatus === 'rejected' ? 'Rejected' : mySupplier?.verificationStatus === 'pending' ? 'Pending Review' : 'Incomplete');
  const pendingCertCount = myRegistration?.certifications.filter(c => c.verificationStatus === 'Pending Review').length || 0;

  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [productName, setProductName] = useState('');
  const [productDesc, setProductDesc] = useState('');
  const [moq, setMoq] = useState<number>(1000);
  const [unit, setUnit] = useState('pieces');
  const [leadTime, setLeadTime] = useState('7-10 days');

  const receivedInquiries = inquiries.filter(i => i.supplierId === mySupplier?.id || i.recipientId === (currentUser?.id || 'user-supplier-1'));

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName || !mySupplier) return;

    addSupplierProduct(mySupplier.id, {
      productName,
      category: mySupplier.category,
      description: productDesc,
      minimumOrderQuantity: moq,
      unit,
      leadTime
    });
    setIsAddProductOpen(false);
    setProductName('');
    setProductDesc('');
  };

  return (
    <div className="bg-surface-muted min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-rmg-100 text-rmg-800 flex items-center justify-center font-bold text-2xl border-2 border-rmg-700">
              <Layers className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-rmg-100 text-rmg-900 font-bold px-2.5 py-0.5 rounded-full uppercase">
                  {mySupplier?.category || 'Supplier Portal'}
                </span>
                <VerificationBadge status={mySupplier?.verificationStatus || 'verified'} />
              </div>
              <h1 className="text-2xl font-extrabold text-gray-900 mt-1">
                {mySupplier?.companyName}
              </h1>
              <p className="text-xs text-gray-500">
                {mySupplier?.address}, {mySupplier?.district} • Managed by {currentUser?.fullName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to={myRegistration ? `/suppliers/edit/${myRegistration.id}` : '/suppliers/register'}
              className="px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{myRegistration ? 'Edit Registration Form' : 'Complete Supplier Registration'}</span>
            </Link>

            <button
              onClick={() => setIsAddProductOpen(true)}
              className="px-5 py-3 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold text-xs flex items-center gap-2 shadow-sm"
            >
              <Plus className="w-4 h-4 text-lime-accent" />
              <span>Publish Catalog Item</span>
            </button>
          </div>
        </div>

        {/* Supplier Registration Verification Status Banner */}
        <div className="mb-8 space-y-4">
          <SupplierStatusBanner
            status={derivedAdminStatus}
            completionPct={myRegistration?.completionPercentage || 0}
            adminRemarks={myRegistration?.adminRemarks}
            reviewedBy={myRegistration?.reviewedBy}
            submittedAt={myRegistration?.submittedAt}
            pendingCertCount={pendingCertCount}
            actionLabel={myRegistration ? 'Open 9-Step Form' : 'Start Registration Wizard'}
            onAction={() => {
              navigate(
                myRegistration
                  ? `/suppliers/edit/${myRegistration.id}`
                  : '/suppliers/register'
              );
            }}
          />

          {myRegistration && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl p-4 border border-gray-200 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-gray-500 block">Certificates Submitted</span>
                  <strong className="text-lg font-black text-gray-900">
                    {myRegistration.certifications.length}
                    <span className="text-[11px] font-semibold text-amber-700 ml-1.5">
                      ({pendingCertCount} Pending)
                    </span>
                  </strong>
                </div>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-gray-200 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-gray-500 block">Machinery Listed</span>
                  <strong className="text-lg font-black text-gray-900">
                    {myRegistration.machinery.filter(m => m.machineName.trim()).length} Types
                  </strong>
                </div>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-gray-200 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-gray-500 block">Profile Completion</span>
                  <strong className="text-lg font-black text-emerald-700">
                    {myRegistration.completionPercentage}%
                  </strong>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 2 Column Layout: Catalog & Inquiries */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Catalog items */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                Published Products & Materials ({mySupplier?.products.length || 0})
              </h2>
            </div>

            <div className="space-y-3">
              {mySupplier?.products.map(p => (
                <div key={p.id} className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-rmg-800" />
                      <h3 className="font-bold text-sm text-gray-900">{p.productName}</h3>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">{p.description}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500 mt-2 font-medium">
                      <span>MOQ: <strong>{p.minimumOrderQuantity.toLocaleString()} {p.unit}</strong></span>
                      <span>Lead Time: <strong>{p.leadTime}</strong></span>
                    </div>
                  </div>

                  <span className="text-[11px] font-bold px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-lg">
                    Active Catalog
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Inquiries */}
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-lg font-bold text-gray-900">
              Buyer Inquiries Inbox ({receivedInquiries.length})
            </h2>

            {receivedInquiries.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-dashed border-gray-300 text-xs text-gray-500">
                No inquiries received yet.
              </div>
            ) : (
              receivedInquiries.map(inq => (
                <div key={inq.id} className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-900">{inq.senderName} ({inq.senderCompany || 'Buyer'})</span>
                    <span className="text-[10px] text-gray-400">{formatDate(inq.createdAt)}</span>
                  </div>
                  <div className="font-semibold text-rmg-800">Re: {inq.subject}</div>
                  <p className="text-gray-600 bg-surface-muted p-2.5 rounded-lg">{inq.message}</p>
                </div>
              ))
            )}
          </div>

        </div>

      </div>

      {/* Add Product Modal */}
      <Modal
        isOpen={isAddProductOpen}
        onClose={() => setIsAddProductOpen(false)}
        title="Publish Product to Supplier Marketplace"
        description="Make materials and trims discoverable to Bangladesh garment makers and buying houses."
        maxWidth="md"
      >
        <form onSubmit={handleAddProduct} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
              Product / Material Title
            </label>
            <input
              type="text"
              required
              value={productName}
              onChange={e => setProductName(e.target.value)}
              placeholder="e.g. #5 Antique Brass Jeans Zippers"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
              Material Specification & Details
            </label>
            <textarea
              required
              rows={3}
              value={productDesc}
              onChange={e => setProductDesc(e.target.value)}
              placeholder="Detail composition, testing reports, wash durability, colors available..."
              className="w-full p-2.5 rounded-xl border border-gray-200 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Minimum Order (MOQ)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  required
                  value={moq}
                  onChange={e => setMoq(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                />
                <input
                  type="text"
                  value={unit}
                  onChange={e => setUnit(e.target.value)}
                  placeholder="unit"
                  className="w-20 px-2 py-2 rounded-xl border border-gray-200 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Lead Time
              </label>
              <input
                type="text"
                required
                value={leadTime}
                onChange={e => setLeadTime(e.target.value)}
                placeholder="e.g. 7-10 days"
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsAddProductOpen(false)}
              className="px-4 py-2 rounded-xl font-semibold text-gray-600 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl font-semibold bg-rmg-900 text-white hover:bg-rmg-800 text-xs"
            >
              Publish to Marketplace
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
