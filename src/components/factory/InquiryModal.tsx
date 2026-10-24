import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Factory, Supplier } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { Send, CheckCircle2 } from 'lucide-react';

interface InquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetFactory?: Factory | null;
  targetSupplier?: Supplier | null;
}

export const InquiryModal: React.FC<InquiryModalProps> = ({
  isOpen,
  onClose,
  targetFactory,
  targetSupplier
}) => {
  const { currentUser } = useAuth();
  const { sendInquiry } = useData();

  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const recipientName = targetFactory?.name || targetSupplier?.companyName || 'Business Entity';
  const recipientId = targetFactory?.ownerId || targetSupplier?.ownerId || 'user-factory-1';

  const presets = [
    'Capacity availability & slot booking for Q1/Q2',
    'MOQ & lead time inquiry for custom apparel program',
    'Request for latest audit report & compliance credentials',
    'Fabric consumption & sample tech-pack review'
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject || !message) return;

    setLoading(true);
    setTimeout(() => {
      sendInquiry({
        senderId: currentUser?.id || 'user-buyer-1',
        senderName: currentUser?.fullName || 'International Buyer',
        senderEmail: currentUser?.email || 'buyer@example.com',
        senderCompany: currentUser?.companyName || 'Apparel Sourcing Co.',
        recipientId: recipientId,
        factoryId: targetFactory?.id,
        factoryName: targetFactory?.name,
        supplierId: targetSupplier?.id,
        supplierName: targetSupplier?.companyName,
        subject,
        message
      });

      setLoading(false);
      setSubmitted(true);
    }, 400);
  };

  const handleClose = () => {
    setSubmitted(false);
    setSubject('');
    setMessage('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={`Direct Inquiry to ${recipientName}`}
      description="Connect directly with the management team. Your contact details and requirements will be delivered instantly."
      maxWidth="lg"
    >
      {submitted ? (
        <div className="text-center py-8 space-y-4">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h4 className="text-lg font-bold text-gray-900">Inquiry Sent Successfully!</h4>
          <p className="text-sm text-gray-600 max-w-sm mx-auto">
            Your inquiry has been delivered to <strong>{recipientName}</strong>. You will receive replies in your portal and registered email.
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
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Sender overview */}
          <div className="bg-surface-muted p-3.5 rounded-xl border border-gray-100 text-xs text-gray-600 flex justify-between">
            <div>
              <span className="font-semibold text-gray-900">Sender:</span> {currentUser?.fullName || 'Guest Buyer'} ({currentUser?.companyName || 'Sourcing Agency'})
            </div>
            <div className="text-gray-500">{currentUser?.email}</div>
          </div>

          {/* Quick Presets */}
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              Select Subject or Quick Template
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {presets.map((p, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => setSubject(p)}
                  className="px-2 py-1 rounded-lg text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 text-left transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>
            <input
              type="text"
              required
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder="e.g. Inquiring about 25,000 pcs polo shirt line capacity"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-rmg-800"
            />
          </div>

          {/* Message Area */}
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              Inquiry Details & Specifications
            </label>
            <textarea
              required
              rows={5}
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Detail your product requirements, target order volume, target delivery month, destination port, or specific questions..."
              className="w-full p-3.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-rmg-800 leading-relaxed"
            />
          </div>

          {/* Footer Submit */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-gray-100">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !subject || !message}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-rmg-900 text-white hover:bg-rmg-800 disabled:opacity-50 transition-colors flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{loading ? 'Sending...' : 'Send Inquiry'}</span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};
