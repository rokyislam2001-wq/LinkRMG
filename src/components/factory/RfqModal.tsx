import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { ManufacturingType } from '../../types';
import { CheckCircle2, FileUp, Sparkles } from 'lucide-react';

interface RfqModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultProductType?: string;
  targetFactoryName?: string;
}

export const RfqModal: React.FC<RfqModalProps> = ({
  isOpen,
  onClose,
  defaultProductType,
  targetFactoryName
}) => {
  const { currentUser } = useAuth();
  const { submitRFQ } = useData();

  const [productType, setProductType] = useState<string>(defaultProductType || 'Knitwear');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState<number>(15000);
  const [unit, setUnit] = useState('pcs');
  const [targetPrice, setTargetPrice] = useState<number>(3.50);
  const [currency, setCurrency] = useState('USD');
  const [deliveryDate, setDeliveryDate] = useState('2027-02-15');
  const [destinationMarket, setDestinationMarket] = useState('EU / Germany (Hamburg Port)');
  const [capabilities, setCapabilities] = useState('Organic Cotton Combed Jersey, Enzyme Bio-Wash');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    setTimeout(() => {
      submitRFQ({
        buyerId: currentUser?.id || 'user-buyer-1',
        buyerName: currentUser?.fullName || 'International Buyer',
        buyerCompany: currentUser?.companyName || 'Nordic Apparel Sourcing S.A.',
        productType,
        description,
        quantity,
        unit,
        targetPrice,
        currency,
        deliveryDate,
        destinationMarket,
        requiredCapabilities: capabilities.split(',').map(c => c.trim()).filter(Boolean),
        status: 'open'
      });

      setLoading(false);
      setSubmitted(true);
    }, 400);
  };

  const handleClose = () => {
    setSubmitted(false);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={targetFactoryName ? `Request Quotation from ${targetFactoryName}` : "Submit Request for Quotation (RFQ)"}
      description="Publish your manufacturing requirement. Verified factories with matching capabilities will review and submit price quotations."
      maxWidth="xl"
    >
      {submitted ? (
        <div className="text-center py-8 space-y-4">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h4 className="text-lg font-bold text-gray-900">RFQ Submitted Successfully!</h4>
          <p className="text-sm text-gray-600 max-w-sm mx-auto">
            Your quotation request has been posted to verified Bangladesh manufacturers. You will receive notifications when factories submit price bids.
          </p>
          <div className="pt-2">
            <button
              onClick={handleClose}
              className="px-5 py-2.5 bg-rmg-900 text-white rounded-xl text-sm font-semibold hover:bg-rmg-800 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Row 1: Product Category & Quantity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Product Category
              </label>
              <select
                value={productType}
                onChange={e => setProductType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800 bg-white"
              >
                <option value="Knitwear">Knitwear (T-Shirts, Polos, Hoodies)</option>
                <option value="Woven">Woven (Shirts, Chinos, Blouses)</option>
                <option value="Denim">Denim (Jeans, Jackets, Skirts)</option>
                <option value="Outerwear">Outerwear (Puffers, Rainwear)</option>
                <option value="Sweater">Sweaters & Knit Pullovers</option>
                <option value="Sportswear">Sportswear & Activewear</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Total Order Quantity
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  required
                  min={100}
                  value={quantity}
                  onChange={e => setQuantity(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
                />
                <select
                  value={unit}
                  onChange={e => setUnit(e.target.value)}
                  className="w-24 px-2 py-2 rounded-xl border border-gray-200 text-xs bg-white"
                >
                  <option value="pcs">pcs</option>
                  <option value="dozens">dozens</option>
                  <option value="sets">sets</option>
                </select>
              </div>
            </div>
          </div>

          {/* Target Price & Currency */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Target FOB Price / Unit
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.01"
                  required
                  value={targetPrice}
                  onChange={e => setTargetPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
                />
                <select
                  value={currency}
                  onChange={e => setCurrency(e.target.value)}
                  className="w-24 px-2 py-2 rounded-xl border border-gray-200 text-xs bg-white"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Target Delivery Date
              </label>
              <input
                type="date"
                required
                value={deliveryDate}
                onChange={e => setDeliveryDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
              />
            </div>
          </div>

          {/* Destination Market */}
          <div>
            <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
              Destination Market & Port
            </label>
            <input
              type="text"
              required
              value={destinationMarket}
              onChange={e => setDestinationMarket(e.target.value)}
              placeholder="e.g. EU / Germany (Hamburg Port), USA (Long Beach)"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
            />
          </div>

          {/* Technical Specs & Description */}
          <div>
            <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
              Detailed Garment Description & Tech-Pack Summary
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Provide fabric composition, GSM, print/embroidery placement, wash instructions, packaging specs, and size breakdown..."
              className="w-full p-3 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800 leading-relaxed"
            />
          </div>

          {/* Capabilities Requirements */}
          <div>
            <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
              Required Certifications & Capabilities (comma-separated)
            </label>
            <input
              type="text"
              value={capabilities}
              onChange={e => setCapabilities(e.target.value)}
              placeholder="e.g. BSCI Grade A, OEKO-TEX Standard 100, GOTS Organic"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
            />
          </div>

          {/* Confidential Notice */}
          <div className="bg-amber-50/70 p-3 rounded-xl border border-amber-200 text-[11px] text-amber-900 leading-normal">
            <strong>Confidentiality Notice:</strong> RFQ technical details and attached tech-packs are accessible only by verified manufacturing facilities matching your product criteria.
          </div>

          {/* Footer Submit */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-gray-100">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl font-semibold text-gray-600 hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl font-semibold bg-rmg-900 text-white hover:bg-rmg-800 disabled:opacity-50 transition-colors flex items-center gap-1.5 text-xs shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5 text-lime-accent" />
              <span>{loading ? 'Submitting...' : 'Publish RFQ to Factories'}</span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};
