import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { FactoryCapability, FactoryMachinery } from '../../types';
import { VerificationBadge, ComplianceScoreBadge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { calculateProfileCompletion } from '../../lib/factoryConstants';
import { 
  Building2, 
  Cpu, 
  Award, 
  Layers, 
  Mail, 
  DollarSign, 
  Plus, 
  Trash2, 
  AlertCircle,
  Eye,
  CheckCircle2,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { formatDate } from '../../lib/utils';

export const FactoryDashboard: React.FC = () => {
  const { currentUser } = useAuth();
  const { factories, updateFactory, inquiries, updateInquiryStatus, quotations } = useData();

  // Find factory owned by current user or fallback to GreenThread for demo account
  const ownedFactories = factories.filter(f => f.ownerId === (currentUser?.id || 'user-factory-1'));
  const myFactory = ownedFactories[0] || (currentUser?.id === 'user-factory-1' ? factories[0] : undefined);

  const [activeTab, setActiveTab] = useState<'overview' | 'capabilities' | 'machinery' | 'certs' | 'inquiries' | 'rfqs'>('overview');

  // Capability add modal state
  const [isAddCapOpen, setIsAddCapOpen] = useState(false);
  const [newCapCat, setNewCapCat] = useState('');
  const [newCapMonthly, setNewCapMonthly] = useState<number>(100000);
  const [newCapMoq, setNewCapMoq] = useState<number>(2000);
  const [newCapLead, setNewCapLead] = useState<number>(45);

  // Machinery add modal state
  const [isAddMachineOpen, setIsAddMachineOpen] = useState(false);
  const [newMachineType, setNewMachineType] = useState('');
  const [newMachineModel, setNewMachineModel] = useState('');
  const [newMachineQty, setNewMachineQty] = useState<number>(20);

  // Inquiries received for this factory
  const receivedInquiries = inquiries.filter(i => i.factoryId === myFactory?.id || i.recipientId === (currentUser?.id || 'user-factory-1'));
  const myQuotations = quotations.filter(q => q.factoryId === myFactory?.id);

  // Profile completion score
  const completionScore = myFactory ? (myFactory.completionPercentage || calculateProfileCompletion(myFactory)) : 0;

  const handleAddCapability = (e: React.FormEvent) => {
    e.preventDefault();
    if (!myFactory || !newCapCat) return;

    const newCap: FactoryCapability = {
      id: `cap-${Date.now()}`,
      factoryId: myFactory.id,
      productCategory: newCapCat,
      monthlyCapacity: newCapMonthly,
      capacityUnit: 'pcs',
      minimumOrderQuantity: newCapMoq,
      leadTimeDays: newCapLead
    };

    updateFactory({
      ...myFactory,
      capabilities: [...myFactory.capabilities, newCap]
    });

    setIsAddCapOpen(false);
    setNewCapCat('');
  };

  const handleDeleteCapability = (capId: string) => {
    if (!myFactory) return;
    updateFactory({
      ...myFactory,
      capabilities: myFactory.capabilities.filter(c => c.id !== capId)
    });
  };

  const handleAddMachine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!myFactory || !newMachineType) return;

    const newMachine: FactoryMachinery = {
      id: `mac-${Date.now()}`,
      factoryId: myFactory.id,
      machineType: newMachineType,
      brandModel: newMachineModel,
      quantity: newMachineQty,
      operationalStatus: 'Operational'
    };

    updateFactory({
      ...myFactory,
      machinery: [...myFactory.machinery, newMachine]
    });

    setIsAddMachineOpen(false);
    setNewMachineType('');
    setNewMachineModel('');
  };

  const handleDeleteMachine = (macId: string) => {
    if (!myFactory) return;
    updateFactory({
      ...myFactory,
      machinery: myFactory.machinery.filter(m => m.id !== macId)
    });
  };

  return (
    <div className="bg-surface-muted min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {!myFactory ? (
          <div className="bg-white rounded-3xl p-10 border border-gray-200 shadow-sm text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-rmg-900 text-lime-accent flex items-center justify-center mx-auto">
              <Building2 className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-extrabold text-gray-900">Register Your Garment Factory on LinkRMG</h1>
            <p className="text-xs text-gray-600 max-w-md mx-auto leading-relaxed">
              Launch our 7-step Factory Profile Wizard to add your legal registration, compliance certificates, production lines, machinery, photo gallery, and documents.
            </p>
            <div className="pt-2">
              <Link
                to="/factories/register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white text-xs font-bold shadow-sm"
              >
                <Sparkles className="w-4 h-4 text-lime-accent" />
                <span>Start Factory Registration Wizard</span>
              </Link>
            </div>
          </div>
        ) : (
        <>
        {/* Top Header Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <img 
              src={myFactory.logoUrl || myFactory.coverImage} 
              alt={myFactory.name} 
              className="w-16 h-16 rounded-2xl object-cover border-2 border-rmg-800"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <VerificationBadge status={myFactory.verificationStatus || 'pending'} />
                <ComplianceScoreBadge score={myFactory.complianceScore || 90} />
              </div>
              <h1 className="text-2xl font-extrabold text-gray-900 mt-1">
                {myFactory.name}
              </h1>
              <p className="text-xs text-gray-500">
                {myFactory.industrialArea || myFactory.district}, Bangladesh • Managed by {currentUser?.fullName}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <Link
                  to={`/factories/edit/${myFactory.id}`}
                  className="px-3.5 py-2 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                >
                  <Sparkles className="w-3.5 h-3.5 text-lime-accent" />
                  <span>Open Full Profile Wizard</span>
                </Link>
                <Link
                  to="/factories/register"
                  className="px-3.5 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5 text-rmg-800" />
                  <span>Register Another Factory</span>
                </Link>
                <Link
                  to={`/factories/${myFactory.slug}`}
                  className="px-3.5 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-rmg-800 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Public Profile</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </div>

          {/* Profile Completion Bar */}
          <div className="lg:w-72 bg-surface-muted p-4 rounded-2xl border border-gray-200">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-gray-700">Profile Completeness</span>
              <span className="text-rmg-800">{completionScore}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-emerald-600 h-2 rounded-full transition-all duration-500" 
                style={{ width: `${completionScore}%` }}
              />
            </div>
            <span className="text-[10px] text-gray-500 mt-1 block">
              Complete certifications, gallery, and legal docs in the wizard to boost buyer trust.
            </span>
          </div>
        </div>

        {myFactory.adminRemarks && (myFactory.verificationStatus === 'needs_correction' || myFactory.verificationStatus === 'rejected') && (
          <div className="mb-6 p-4 rounded-2xl bg-sky-50 border border-sky-200 text-sky-950 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-bold">Admin Verification Feedback</strong>
                <span>{myFactory.adminRemarks}</span>
              </div>
            </div>
            <Link
              to={`/factories/edit/${myFactory.id}`}
              className="px-3.5 py-2 rounded-xl bg-rmg-900 text-white font-bold shrink-0"
            >
              Update &amp; Resubmit →
            </Link>
          </div>
        )}

        {/* Quick Analytics Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Buyer Views</span>
            <div className="text-2xl font-black text-gray-900 mt-1">1,480</div>
            <span className="text-xs text-emerald-700 font-medium">+18% this month</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Inquiries Received</span>
            <div className="text-2xl font-black text-gray-900 mt-1">{receivedInquiries.length}</div>
            <span className="text-xs text-rmg-800 font-medium">From European & US buyers</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Quoted RFQs</span>
            <div className="text-2xl font-black text-gray-900 mt-1">{myQuotations.length}</div>
            <span className="text-xs text-gray-500 font-medium">Bids in review</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Machinery Active</span>
            <div className="text-2xl font-black text-gray-900 mt-1">
              {myFactory?.machinery.reduce((s, m) => s + m.quantity, 0)} units
            </div>
            <span className="text-xs text-gray-500 font-medium">Operational capacity</span>
          </div>
        </div>

        {/* Tabs Bar */}
        <div className="flex border-b border-gray-200 mb-6 gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-3 px-4 font-bold text-xs flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'overview' ? 'border-rmg-800 text-rmg-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Profile Details</span>
          </button>

          <button
            onClick={() => setActiveTab('capabilities')}
            className={`pb-3 px-4 font-bold text-xs flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'capabilities' ? 'border-rmg-800 text-rmg-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Capacities & MOQs ({myFactory?.capabilities.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('machinery')}
            className={`pb-3 px-4 font-bold text-xs flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'machinery' ? 'border-rmg-800 text-rmg-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>Machinery Inventory ({myFactory?.machinery.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('certs')}
            className={`pb-3 px-4 font-bold text-xs flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'certs' ? 'border-rmg-800 text-rmg-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Certificates ({myFactory?.certifications.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('inquiries')}
            className={`pb-3 px-4 font-bold text-xs flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'inquiries' ? 'border-rmg-800 text-rmg-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Mail className="w-4 h-4" />
            <span>Buyer Inquiries ({receivedInquiries.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('rfqs')}
            className={`pb-3 px-4 font-bold text-xs flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'rfqs' ? 'border-rmg-800 text-rmg-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>Quotation Responses ({myQuotations.length})</span>
          </button>
        </div>

        {/* Tab 1: Profile Overview */}
        {activeTab === 'overview' && myFactory && (
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Company Information</h2>
              <p className="text-xs text-gray-500">Public profile details displayed on the LinkRMG directory.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Factory Name</label>
                <input
                  type="text"
                  value={myFactory.name}
                  onChange={e => updateFactory({ ...myFactory, name: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-gray-200 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Tagline</label>
                <input
                  type="text"
                  value={myFactory.tagline}
                  onChange={e => updateFactory({ ...myFactory, tagline: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-gray-200 text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">District</label>
                <input
                  type="text"
                  value={myFactory.district}
                  onChange={e => updateFactory({ ...myFactory, district: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-gray-200 text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Industrial Area / Zone</label>
                <input
                  type="text"
                  value={myFactory.industrialArea || ''}
                  onChange={e => updateFactory({ ...myFactory, industrialArea: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-gray-200 text-xs"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-bold text-gray-700 mb-1">Company Overview</label>
                <textarea
                  rows={4}
                  value={myFactory.description}
                  onChange={e => updateFactory({ ...myFactory, description: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-gray-200 text-xs leading-relaxed"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                Changes auto-saved to system
              </span>
            </div>
          </div>
        )}

        {/* Tab 2: Capabilities */}
        {activeTab === 'capabilities' && myFactory && (
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Manufacturing Capabilities & Output</h2>
                <p className="text-xs text-gray-500">Define product categories, monthly unit capacity, and minimum orders.</p>
              </div>

              <button
                onClick={() => setIsAddCapOpen(true)}
                className="px-4 py-2 bg-rmg-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Capability</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="p-3 font-bold text-gray-700">Product Category</th>
                    <th className="p-3 font-bold text-gray-700">Monthly Capacity</th>
                    <th className="p-3 font-bold text-gray-700">MOQ</th>
                    <th className="p-3 font-bold text-gray-700">Lead Time</th>
                    <th className="p-3 font-bold text-gray-700 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {myFactory.capabilities.map(cap => (
                    <tr key={cap.id}>
                      <td className="p-3 font-semibold text-gray-900">{cap.productCategory}</td>
                      <td className="p-3 font-bold text-rmg-800">{cap.monthlyCapacity.toLocaleString()} pcs</td>
                      <td className="p-3 text-gray-700">{cap.minimumOrderQuantity.toLocaleString()} pcs</td>
                      <td className="p-3 text-gray-600">{cap.leadTimeDays} days</td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => handleDeleteCapability(cap.id)}
                          className="text-rose-500 hover:text-rose-700 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Machinery */}
        {activeTab === 'machinery' && myFactory && (
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Machinery & Equipment Inventory</h2>
                <p className="text-xs text-gray-500">Provide machine models and counts to establish production credibility.</p>
              </div>

              <button
                onClick={() => setIsAddMachineOpen(true)}
                className="px-4 py-2 bg-rmg-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Machine Type</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {myFactory.machinery.map(m => (
                <div key={m.id} className="p-4 rounded-xl border border-gray-200 bg-surface-muted flex items-start justify-between">
                  <div>
                    <span className="font-bold text-sm text-gray-900 block">{m.machineType}</span>
                    <span className="text-xs text-rmg-800 font-semibold">{m.quantity} Units</span>
                    {m.brandModel && (
                      <span className="text-[11px] text-gray-500 block mt-0.5">{m.brandModel}</span>
                    )}
                  </div>

                  <button
                    onClick={() => handleDeleteMachine(m.id)}
                    className="text-gray-400 hover:text-rose-500 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Certifications */}
        {activeTab === 'certs' && myFactory && (
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Audited Compliance Certifications</h2>
              <p className="text-xs text-gray-500">Certificates verified by the LinkRMG compliance administration desk.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {myFactory.certifications.map(c => (
                <div key={c.id} className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-emerald-900">{c.certificationType}</span>
                    <VerificationBadge status={c.verificationStatus} size="sm" />
                  </div>
                  <div className="text-xs text-gray-700">Issued by: {c.issuer}</div>
                  <div className="text-[11px] text-gray-500">
                    Valid until: {formatDate(c.expiryDate)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 5: Inquiries */}
        {activeTab === 'inquiries' && (
          <div className="space-y-4">
            {receivedInquiries.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-gray-300">
                <Mail className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <h3 className="font-bold text-sm text-gray-900">No buyer inquiries in inbox</h3>
                <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                  When global buyers submit inquiries from your public factory profile, they will appear here.
                </p>
              </div>
            ) : (
              receivedInquiries.map(inq => (
                <div key={inq.id} className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs text-gray-400 block mb-0.5">{formatDate(inq.createdAt)}</span>
                      <h3 className="font-bold text-sm text-gray-900">
                        From: {inq.senderName} ({inq.senderCompany || 'Buyer'})
                      </h3>
                      <div className="text-xs text-gray-500">{inq.senderEmail}</div>
                      <div className="text-xs font-semibold text-rmg-800 mt-1">
                        Subject: {inq.subject}
                      </div>
                    </div>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {inq.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>

                  <p className="text-xs text-gray-700 bg-surface-muted p-3.5 rounded-xl leading-relaxed">
                    {inq.message}
                  </p>

                  <div className="flex items-center gap-2 pt-1">
                    {inq.status !== 'in_discussion' && (
                      <button
                        onClick={() => updateInquiryStatus(inq.id, 'in_discussion')}
                        className="px-3.5 py-1.5 rounded-lg bg-rmg-800 text-white font-bold text-xs"
                      >
                        Mark In Discussion
                      </button>
                    )}
                    {inq.status !== 'closed' && (
                      <button
                        onClick={() => updateInquiryStatus(inq.id, 'closed')}
                        className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 text-xs font-semibold hover:bg-gray-50"
                      >
                        Close Thread
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 6: RFQs */}
        {activeTab === 'rfqs' && (
          <div className="space-y-4">
            {myQuotations.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-gray-300">
                <DollarSign className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <h3 className="font-bold text-sm text-gray-900">No active quotations submitted</h3>
                <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                  Browse the RFQ Marketplace to find matching buyer requirements and submit price bids.
                </p>
              </div>
            ) : (
              myQuotations.map(quote => (
                <div key={quote.id} className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gray-900">RFQ #{quote.buyerRequestId}</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        {quote.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="text-sm font-extrabold text-rmg-900">
                      Quoted FOB: ${quote.quotedPrice} {quote.currency} / pc
                    </div>

                    <div className="text-xs text-gray-600">
                      Lead Time: {quote.leadTimeDays} days • Terms: {quote.terms}
                    </div>
                  </div>

                  <div className="text-xs text-gray-400">
                    Submitted: {formatDate(quote.createdAt)}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        </>
        )}

      </div>

      {/* Add Capability Modal */}
      <Modal
        isOpen={isAddCapOpen}
        onClose={() => setIsAddCapOpen(false)}
        title="Add Manufacturing Capability"
        description="Specify monthly production capacity and minimum order requirements."
        maxWidth="md"
      >
        <form onSubmit={handleAddCapability} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
              Product Category / Garment Type
            </label>
            <input
              type="text"
              required
              value={newCapCat}
              onChange={e => setNewCapCat(e.target.value)}
              placeholder="e.g. Organic Cotton Polo Shirts"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Monthly Capacity (pcs)
              </label>
              <input
                type="number"
                required
                value={newCapMonthly}
                onChange={e => setNewCapMonthly(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Minimum Order (MOQ)
              </label>
              <input
                type="number"
                required
                value={newCapMoq}
                onChange={e => setNewCapMoq(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
              Standard Lead Time (Days)
            </label>
            <input
              type="number"
              required
              value={newCapLead}
              onChange={e => setNewCapLead(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsAddCapOpen(false)}
              className="px-4 py-2 rounded-xl font-semibold text-gray-600 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl font-semibold bg-rmg-900 text-white hover:bg-rmg-800 text-xs"
            >
              Save Capability
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Machinery Modal */}
      <Modal
        isOpen={isAddMachineOpen}
        onClose={() => setIsAddMachineOpen(false)}
        title="Add Machinery / Automated Equipment"
        description="Add sewing, knitting, laser, or washing machines."
        maxWidth="md"
      >
        <form onSubmit={handleAddMachine} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
              Machine Type
            </label>
            <input
              type="text"
              required
              value={newMachineType}
              onChange={e => setNewMachineType(e.target.value)}
              placeholder="e.g. Automatic Jean Pocket Setter"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Brand & Model
              </label>
              <input
                type="text"
                value={newMachineModel}
                onChange={e => setNewMachineModel(e.target.value)}
                placeholder="e.g. Brother BAS-311HN"
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Quantity (Units)
              </label>
              <input
                type="number"
                required
                value={newMachineQty}
                onChange={e => setNewMachineQty(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsAddMachineOpen(false)}
              className="px-4 py-2 rounded-xl font-semibold text-gray-600 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl font-semibold bg-rmg-900 text-white hover:bg-rmg-800 text-xs"
            >
              Add Machinery
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
