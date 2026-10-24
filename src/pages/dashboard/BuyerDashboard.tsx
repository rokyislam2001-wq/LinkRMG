import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { RfqModal } from '../../components/factory/RfqModal';
import { InquiryModal } from '../../components/factory/InquiryModal';
import { FactoryCard } from '../../components/factory/FactoryCard';
import { Factory } from '../../types';
import { 
  Building2, 
  FileText, 
  Mail, 
  Heart, 
  Plus, 
  CheckCircle2, 
  Clock, 
  ArrowRight, 
  Bell, 
  DollarSign,
  TrendingUp,
  Trash2
} from 'lucide-react';
import { formatCurrency, formatDate } from '../../lib/utils';

export const BuyerDashboard: React.FC = () => {
  const { currentUser } = useAuth();
  const { 
    factories, 
    buyerRequests, 
    quotations, 
    inquiries, 
    savedFactoryIds, 
    toggleSaveFactory,
    updateInquiryStatus,
    updateQuotationStatus
  } = useData();

  const [activeTab, setActiveTab] = useState<'rfqs' | 'quotes' | 'inquiries' | 'saved'>('rfqs');
  const [isRfqModalOpen, setIsRfqModalOpen] = useState(false);
  const [inquiryFactory, setInquiryFactory] = useState<Factory | null>(null);

  // Filter buyer's specific data
  const myRfqs = buyerRequests.filter(r => r.buyerId === (currentUser?.id || 'user-buyer-1'));
  const myRfqIds = myRfqs.map(r => r.id);
  const myReceivedQuotes = quotations.filter(q => myRfqIds.includes(q.buyerRequestId));
  const myInquiries = inquiries.filter(i => i.senderId === (currentUser?.id || 'user-buyer-1'));
  const mySavedFactories = factories.filter(f => savedFactoryIds.includes(f.id));

  return (
    <div className="bg-surface-muted min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Welcome Banner */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <img 
              src={currentUser?.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"} 
              alt="Buyer avatar" 
              className="w-16 h-16 rounded-2xl object-cover border-2 border-rmg-800"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-rmg-100 text-rmg-900 font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  International Buyer Portal
                </span>
                <span className="text-xs text-gray-500 font-medium">Account Status: Active</span>
              </div>
              <h1 className="text-2xl font-extrabold text-gray-900 mt-1">
                Welcome, {currentUser?.fullName || 'Sophie Miller'}
              </h1>
              <p className="text-xs text-gray-500">
                {currentUser?.companyName || 'Nordic Apparel Sourcing S.A.'} • {currentUser?.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsRfqModalOpen(true)}
              className="px-5 py-3 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4 text-lime-accent" />
              <span>Submit New RFQ</span>
            </button>

            <Link
              to="/factories"
              className="px-4 py-3 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 font-bold text-xs transition-colors"
            >
              Discover Factories
            </Link>
          </div>
        </div>

        {/* Quick Summary Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Submitted RFQs</span>
            <div className="text-2xl font-black text-gray-900 mt-1">{myRfqs.length}</div>
            <span className="text-xs text-emerald-700 font-medium">{myRfqs.filter(r => r.status === 'open').length} currently active</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Factory Quotations</span>
            <div className="text-2xl font-black text-gray-900 mt-1">{myReceivedQuotes.length}</div>
            <span className="text-xs text-rmg-800 font-medium">Bids received from manufacturers</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Sent Inquiries</span>
            <div className="text-2xl font-black text-gray-900 mt-1">{myInquiries.length}</div>
            <span className="text-xs text-gray-500 font-medium">Factory communications</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Saved Shortlist</span>
            <div className="text-2xl font-black text-gray-900 mt-1">{mySavedFactories.length}</div>
            <span className="text-xs text-gray-500 font-medium">Preferred suppliers</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-200 mb-6 gap-2">
          <button
            onClick={() => setActiveTab('rfqs')}
            className={`pb-3 px-4 font-bold text-xs flex items-center gap-1.5 border-b-2 transition-all ${
              activeTab === 'rfqs'
                ? 'border-rmg-800 text-rmg-900'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>My RFQ Sourcing Programs ({myRfqs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('quotes')}
            className={`pb-3 px-4 font-bold text-xs flex items-center gap-1.5 border-b-2 transition-all ${
              activeTab === 'quotes'
                ? 'border-rmg-800 text-rmg-900'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>Received Price Quotations ({myReceivedQuotes.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('inquiries')}
            className={`pb-3 px-4 font-bold text-xs flex items-center gap-1.5 border-b-2 transition-all ${
              activeTab === 'inquiries'
                ? 'border-rmg-800 text-rmg-900'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Mail className="w-4 h-4" />
            <span>Inquiry Conversations ({myInquiries.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('saved')}
            className={`pb-3 px-4 font-bold text-xs flex items-center gap-1.5 border-b-2 transition-all ${
              activeTab === 'saved'
                ? 'border-rmg-800 text-rmg-900'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Heart className="w-4 h-4" />
            <span>Saved Factories ({mySavedFactories.length})</span>
          </button>
        </div>

        {/* Tab 1: RFQs */}
        {activeTab === 'rfqs' && (
          <div className="space-y-4">
            {myRfqs.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-gray-300">
                <FileText className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <h3 className="font-bold text-sm text-gray-900">No active RFQs submitted yet</h3>
                <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                  Submit an RFQ with your target quantities, delivery date, and technical specs to get bids from verified factories.
                </p>
                <button
                  onClick={() => setIsRfqModalOpen(true)}
                  className="mt-4 px-4 py-2 bg-rmg-900 text-white rounded-xl text-xs font-bold"
                >
                  Post First RFQ
                </button>
              </div>
            ) : (
              myRfqs.map(rfq => (
                <div key={rfq.id} className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-rmg-100 text-rmg-800">
                        {rfq.productType}
                      </span>
                      <span className="text-xs text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded font-semibold border border-emerald-200">
                        Status: {rfq.status.toUpperCase()}
                      </span>
                      <span className="text-xs text-gray-400">Created: {formatDate(rfq.createdAt)}</span>
                    </div>

                    <h3 className="font-bold text-base text-gray-900">
                      {rfq.quantity.toLocaleString()} {rfq.unit} • Target Delivery: {formatDate(rfq.deliveryDate)}
                    </h3>

                    <p className="text-xs text-gray-600 line-clamp-2 max-w-2xl">
                      {rfq.description}
                    </p>

                    <div className="text-xs text-gray-500">
                      Market: <strong>{rfq.destinationMarket}</strong> | Target: <strong>{rfq.targetPrice ? `$${rfq.targetPrice}` : 'Open'}</strong>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="block text-xs font-bold text-rmg-800 bg-rmg-50 px-3 py-1 rounded-lg">
                      {rfq.quotationCount || 0} Quotations Received
                    </span>
                    <button
                      onClick={() => setActiveTab('quotes')}
                      className="text-xs text-rmg-800 hover:underline font-bold mt-2 inline-block"
                    >
                      View Submitted Bids →
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 2: Received Quotes */}
        {activeTab === 'quotes' && (
          <div className="space-y-4">
            {myReceivedQuotes.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-gray-300">
                <DollarSign className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <h3 className="font-bold text-sm text-gray-900">No factory quotations received yet</h3>
                <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                  When factories review your RFQs and submit pricing proposals, they will appear here.
                </p>
              </div>
            ) : (
              myReceivedQuotes.map(quote => (
                <div key={quote.id} className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-base text-gray-900">{quote.factoryName}</span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                        quote.status === 'accepted' ? 'bg-emerald-100 text-emerald-800' :
                        quote.status === 'declined' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {quote.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="text-xs text-gray-600">
                      Quoted FOB: <strong className="text-emerald-700 text-sm">{formatCurrency(quote.quotedPrice, quote.currency)} / pc</strong> • Lead Time: <strong>{quote.leadTimeDays} days</strong>
                    </div>

                    <p className="text-xs text-gray-600 bg-surface-muted p-2.5 rounded-lg max-w-xl">
                      <strong>Payment Terms:</strong> {quote.terms}
                    </p>

                    <div className="text-[11px] text-gray-400">
                      Valid until: {formatDate(quote.validityDate)} • Submitted: {formatDate(quote.createdAt)}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 shrink-0">
                    {quote.status === 'submitted' && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuotationStatus(quote.id, 'accepted')}
                          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold"
                        >
                          Accept Quotation
                        </button>
                        <button
                          onClick={() => updateQuotationStatus(quote.id, 'declined')}
                          className="px-3 py-2 border border-gray-200 hover:bg-rose-50 text-rose-600 rounded-xl text-xs font-bold"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 3: Inquiries */}
        {activeTab === 'inquiries' && (
          <div className="space-y-4">
            {myInquiries.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-gray-300">
                <Mail className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <h3 className="font-bold text-sm text-gray-900">No direct inquiries sent</h3>
                <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                  Browse the factory or supplier directory and click "Send Inquiry" to start discussions.
                </p>
              </div>
            ) : (
              myInquiries.map(inq => (
                <div key={inq.id} className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs text-gray-400 block mb-0.5">{formatDate(inq.createdAt)}</span>
                      <h3 className="font-bold text-sm text-gray-900">
                        To: {inq.factoryName || inq.supplierName || 'Business Partner'}
                      </h3>
                      <div className="text-xs font-semibold text-rmg-800 mt-0.5">
                        Subject: {inq.subject}
                      </div>
                    </div>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {inq.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>

                  <p className="text-xs text-gray-600 bg-surface-muted p-3 rounded-xl leading-relaxed">
                    {inq.message}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 4: Saved Factories */}
        {activeTab === 'saved' && (
          <div>
            {mySavedFactories.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-gray-300">
                <Heart className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <h3 className="font-bold text-sm text-gray-900">No factories saved in shortlist</h3>
                <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                  Click the heart icon on any factory in the directory to bookmark it for quick access.
                </p>
                <Link
                  to="/factories"
                  className="mt-4 px-4 py-2 bg-rmg-900 text-white rounded-xl text-xs font-bold inline-block"
                >
                  Browse Factories
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {mySavedFactories.map(factory => (
                  <FactoryCard
                    key={factory.id}
                    factory={factory}
                    viewMode="grid"
                    onInquire={f => setInquiryFactory(f)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      <RfqModal
        isOpen={isRfqModalOpen}
        onClose={() => setIsRfqModalOpen(false)}
      />

      <InquiryModal
        isOpen={!!inquiryFactory}
        onClose={() => setInquiryFactory(null)}
        targetFactory={inquiryFactory}
      />
    </div>
  );
};
