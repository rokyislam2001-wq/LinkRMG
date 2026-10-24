import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { BuyerRequest } from '../types';
import { RfqModal } from '../components/factory/RfqModal';
import { Modal } from '../components/common/Modal';
import { 
  Plus, 
  Globe, 
  DollarSign, 
  CheckCircle2, 
  Send,
  Lock
} from 'lucide-react';
import { formatCurrency, formatDate } from '../lib/utils';

export const RfqPage: React.FC = () => {
  const { buyerRequests, submitQuotation, factories } = useData();
  const { currentUser, role } = useAuth();

  const [isSubmitRfqOpen, setIsSubmitRfqOpen] = useState(false);
  const [quotingRfq, setQuotingRfq] = useState<BuyerRequest | null>(null);

  // Quote form state
  const [quotedPrice, setQuotedPrice] = useState<number>(3.25);
  const [currency, setCurrency] = useState('USD');
  const [leadTimeDays, setLeadTimeDays] = useState<number>(45);
  const [validityDate, setValidityDate] = useState('2026-12-31');
  const [terms, setTerms] = useState('FOB Chattogram Port. 30% advance, 70% against Bill of Lading.');
  const [submittingQuote, setSubmittingQuote] = useState(false);
  const [quoteSuccess, setQuoteSuccess] = useState(false);

  // Filter state
  const [selectedType, setSelectedType] = useState('All');

  const handleOpenQuote = (rfq: BuyerRequest) => {
    setQuotingRfq(rfq);
    setQuotedPrice(rfq.targetPrice || 3.50);
    setQuoteSuccess(false);
  };

  const handleQuoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quotingRfq) return;

    setSubmittingQuote(true);
    setTimeout(() => {
      submitQuotation({
        buyerRequestId: quotingRfq.id,
        factoryId: factories[0]?.id || 'fac-1',
        factoryName: factories[0]?.name || 'GreenThread Eco Apparel Ltd.',
        submittedBy: currentUser?.id || 'user-factory-1',
        quotedPrice,
        currency,
        leadTimeDays,
        validityDate,
        terms
      });

      setSubmittingQuote(false);
      setQuoteSuccess(true);
    }, 400);
  };

  const filteredRfqs = buyerRequests.filter(r => {
    if (selectedType !== 'All' && r.productType !== selectedType) return false;
    return true;
  });

  return (
    <div className="bg-surface-muted min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
              <span>Home</span>
              <span>/</span>
              <span className="text-gray-900 font-semibold">RFQ Marketplace</span>
            </div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
              Request for Quotation (RFQ) Board
            </h1>
            <p className="text-sm text-gray-600 mt-1 max-w-2xl">
              Verified global apparel sourcing programs. Match your factory’s monthly capacity and submit formal FOB price quotations.
            </p>
          </div>

          <button
            onClick={() => setIsSubmitRfqOpen(true)}
            className="px-5 py-3 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold text-xs flex items-center gap-2 shadow-md transition-colors"
          >
            <Plus className="w-4 h-4 text-lime-accent" />
            <span>Post New Sourcing RFQ</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm mb-6 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-gray-700">Filter Category:</span>
            {['All', 'Knitwear', 'Denim', 'Outerwear', 'Woven', 'Sweater'].map(type => (
              <button
                key={type}
                onClick={() => setSelectedType(type)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  selectedType === type
                    ? 'bg-rmg-900 text-white'
                    : 'bg-surface-muted text-gray-600 hover:bg-gray-200'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-gray-500 font-medium">
            <Lock className="w-3.5 h-3.5 text-amber-600" />
            <span>Quotes are confidential & delivered to the posting buyer</span>
          </div>
        </div>

        {/* RFQ Cards Grid */}
        <div className="space-y-4">
          {filteredRfqs.map(rfq => (
            <div
              key={rfq.id}
              className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-card-hover transition-all duration-200 flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
              <div className="space-y-3 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-rmg-100 text-rmg-800">
                    {rfq.productType}
                  </span>
                  <span className="text-xs text-gray-500 font-medium flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-rmg-700" />
                    Market: {rfq.destinationMarket}
                  </span>
                  <span className="text-xs text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded font-semibold border border-emerald-200">
                    Status: {rfq.status.toUpperCase()}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    {rfq.quantity.toLocaleString()} {rfq.unit} — {rfq.productType} Sourcing Program
                  </h3>
                  <div className="text-xs text-gray-500 mt-0.5">
                    Posted by: <strong>{rfq.buyerCompany}</strong> ({rfq.buyerName}) • {formatDate(rfq.createdAt)}
                  </div>
                </div>

                <p className="text-xs text-gray-600 leading-relaxed max-w-3xl">
                  {rfq.description}
                </p>

                {/* Requirements Chips */}
                {rfq.requiredCapabilities && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {rfq.requiredCapabilities.map((req, i) => (
                      <span key={i} className="px-2 py-0.5 rounded text-[11px] font-medium bg-gray-100 text-gray-700">
                        ✓ {req}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Side Specs & Action */}
              <div className="md:w-64 shrink-0 bg-surface-muted p-4 rounded-xl border border-gray-200/80 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5 text-xs text-gray-600">
                  <div className="flex justify-between">
                    <span className="text-gray-400 font-medium">Target FOB:</span>
                    <strong className="text-gray-900 font-bold">
                      {rfq.targetPrice ? formatCurrency(rfq.targetPrice, rfq.currency) : 'Undisclosed'}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400 font-medium">Target Delivery:</span>
                    <strong className="text-gray-900 font-bold">{formatDate(rfq.deliveryDate)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400 font-medium">Quotes Submitted:</span>
                    <strong className="text-rmg-800 font-bold">{rfq.quotationCount || 0} proposals</strong>
                  </div>
                </div>

                <button
                  onClick={() => handleOpenQuote(rfq)}
                  className="w-full py-2.5 px-3 bg-rmg-900 hover:bg-rmg-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <DollarSign className="w-3.5 h-3.5 text-lime-accent" />
                  <span>Submit Price Quote</span>
                </button>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* Submit RFQ Modal */}
      <RfqModal
        isOpen={isSubmitRfqOpen}
        onClose={() => setIsSubmitRfqOpen(false)}
      />

      {/* Quote Submission Modal */}
      <Modal
        isOpen={!!quotingRfq}
        onClose={() => setQuotingRfq(null)}
        title={`Submit Formal Quotation for RFQ #${quotingRfq?.id}`}
        description={`Provide your FOB unit price and confirmed lead times to ${quotingRfq?.buyerCompany}.`}
        maxWidth="lg"
      >
        {quoteSuccess ? (
          <div className="text-center py-8 space-y-4">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-lg font-bold text-gray-900">Quotation Submitted!</h4>
            <p className="text-sm text-gray-600 max-w-sm mx-auto">
              Your quotation of <strong>{quotedPrice} {currency}</strong> has been delivered to {quotingRfq?.buyerCompany}. You can track responses in your Factory Dashboard.
            </p>
            <div className="pt-2">
              <button
                onClick={() => setQuotingRfq(null)}
                className="px-5 py-2.5 bg-rmg-900 text-white rounded-xl text-sm font-semibold hover:bg-rmg-800 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleQuoteSubmit} className="space-y-4 text-xs">
            <div className="bg-surface-muted p-3 rounded-xl border border-gray-100 space-y-1">
              <div className="font-bold text-gray-900">{quotingRfq?.productType} — {quotingRfq?.quantity.toLocaleString()} {quotingRfq?.unit}</div>
              <div className="text-gray-500">Destination: {quotingRfq?.destinationMarket} | Target: {quotingRfq?.targetPrice ? `$${quotingRfq.targetPrice}` : 'Open'}</div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                  Quoted FOB Price / Unit
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={quotedPrice}
                    onChange={e => setQuotedPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
                  />
                  <select
                    value={currency}
                    onChange={e => setCurrency(e.target.value)}
                    className="w-20 px-2 py-2 rounded-xl border border-gray-200 text-xs bg-white"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                  Lead Time (Days from L/C)
                </label>
                <input
                  type="number"
                  required
                  value={leadTimeDays}
                  onChange={e => setLeadTimeDays(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Quote Validity Expiration Date
              </label>
              <input
                type="date"
                required
                value={validityDate}
                onChange={e => setValidityDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Commercial Payment & Delivery Terms
              </label>
              <textarea
                required
                rows={3}
                value={terms}
                onChange={e => setTerms(e.target.value)}
                className="w-full p-3 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800 leading-relaxed"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setQuotingRfq(null)}
                className="px-4 py-2 rounded-xl font-semibold text-gray-600 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingQuote}
                className="px-5 py-2.5 rounded-xl font-semibold bg-rmg-900 text-white hover:bg-rmg-800 disabled:opacity-50 text-xs flex items-center gap-1.5 shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submittingQuote ? 'Submitting...' : 'Submit Quotation'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
