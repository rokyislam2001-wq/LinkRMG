import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Edit3 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { InquiryModal } from '../components/factory/InquiryModal';
import { RfqModal } from '../components/factory/RfqModal';
import { FactoryProfilePreview } from '../components/factory-wizard/FactoryProfilePreview';

export const FactoryDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { currentUser, role } = useAuth();
  const { factories, toggleSaveFactory, savedFactoryIds } = useData();

  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const [isRfqOpen, setIsRfqOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const factory = factories.find((f) => f.slug === slug) || factories[0];

  if (!factory) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-xl font-bold text-gray-900">Factory not found</h2>
        <Link to="/factories" className="text-rmg-800 text-sm mt-2 inline-block font-semibold">
          ← Back to Factory Directory
        </Link>
      </div>
    );
  }

  const isSaved = savedFactoryIds.includes(factory.id);
  const isOwnerOrAdmin =
    role === 'super_admin' ||
    role === 'admin' ||
    role === 'moderator' ||
    (currentUser?.id && currentUser.id === factory.ownerId);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-surface-muted min-h-screen py-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/factories"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-gray-800 text-xs font-semibold transition-colors shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Directory</span>
          </Link>

          {isOwnerOrAdmin && (
            <Link
              to={`/factories/edit/${factory.id}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white text-xs font-bold shadow-sm"
            >
              <Edit3 className="w-3.5 h-3.5 text-lime-accent" />
              <span>Edit Profile in Wizard</span>
            </Link>
          )}
        </div>

        <FactoryProfilePreview
          factory={factory}
          isPublicBuyerView={!isOwnerOrAdmin}
          isSaved={isSaved}
          onToggleSave={() => toggleSaveFactory(factory.id)}
          onSendInquiry={() => setIsInquiryOpen(true)}
          onRequestRfq={() => setIsRfqOpen(true)}
          onCopyLink={handleCopyLink}
          copied={copied}
        />
      </div>

      <InquiryModal
        isOpen={isInquiryOpen}
        onClose={() => setIsInquiryOpen(false)}
        targetFactory={factory}
      />

      <RfqModal
        isOpen={isRfqOpen}
        onClose={() => setIsRfqOpen(false)}
        defaultProductType={factory.manufacturingTypes[0]}
        targetFactoryName={factory.name}
      />
    </div>
  );
};
