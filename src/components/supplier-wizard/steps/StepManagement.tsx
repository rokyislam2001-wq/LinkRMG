import React from 'react';
import {
  Mail,
  MessageCircle,
  Phone,
  Plus,
  Star,
  Trash2,
  UserCircle2,
  Users,
} from 'lucide-react';
import { ManagementContact } from '../../../types/supplierRegistration';
import { cn } from '../../../lib/utils';

const inputClass =
  'w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20';

interface StepManagementProps {
  contacts: ManagementContact[];
  onChange: (next: ManagementContact[]) => void;
}

export const StepManagement: React.FC<StepManagementProps> = ({ contacts, onChange }) => {
  const updateContact = (id: string, patch: Partial<ManagementContact>) => {
    onChange(contacts.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const setPrimary = (id: string) => {
    onChange(contacts.map((c) => ({ ...c, isPrimary: c.id === id })));
  };

  const addCustomContact = () => {
    onChange([
      ...contacts,
      {
        id: `mgmt-custom-${Date.now()}`,
        roleTitle: '',
        name: '',
        email: '',
        phone: '',
        whatsapp: '',
        isPrimary: false,
        isCustom: true,
      },
    ]);
  };

  const removeCustomContact = (id: string) => {
    onChange(contacts.filter((c) => c.id !== id));
  };

  return (
    <div className="space-y-6 animate-wizard-step">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-100">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">
              Management Information
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Connect international sourcing teams directly with your decision-makers across leadership, compliance, and merchandising.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={addCustomContact}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Key Contact</span>
        </button>
      </div>

      {/* Contact Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {contacts.map((contact) => (
          <div
            key={contact.id}
            className={cn(
              'p-5 rounded-2xl border-2 bg-white transition-all space-y-4',
              contact.isPrimary
                ? 'border-emerald-500 shadow-md bg-emerald-50/20'
                : 'border-gray-200 hover:border-emerald-300 shadow-xs'
            )}
          >
            {/* Card Header */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div
                  className={cn(
                    'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
                    contact.isPrimary
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-100 text-emerald-700'
                  )}
                >
                  <UserCircle2 className="w-5 h-5" />
                </div>

                {contact.isCustom ? (
                  <input
                    type="text"
                    value={contact.roleTitle}
                    onChange={(e) =>
                      updateContact(contact.id, { roleTitle: e.target.value })
                    }
                    placeholder="Designation (e.g. Export Head)"
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs font-bold text-gray-900 focus:outline-none focus:border-emerald-600"
                  />
                ) : (
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-gray-900 truncate">
                      {contact.roleTitle}
                    </h3>
                    {contact.isPrimary && (
                      <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
                        Primary Buyer Contact
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setPrimary(contact.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 transition-colors',
                    contact.isPrimary
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-amber-50 hover:text-amber-700'
                  )}
                  title="Mark as primary buyer contact"
                >
                  <Star className={cn('w-3 h-3', contact.isPrimary && 'fill-lime-accent text-lime-accent')} />
                  <span>{contact.isPrimary ? 'Primary' : 'Set Primary'}</span>
                </button>

                {contact.isCustom && (
                  <button
                    type="button"
                    onClick={() => removeCustomContact(contact.id)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                    aria-label="Remove contact"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={contact.name}
                  onChange={(e) => updateContact(contact.id, { name: e.target.value })}
                  placeholder={`Enter ${contact.roleTitle || 'contact'} full name`}
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3 h-3 text-emerald-600" /> Email
                  </span>
                </label>
                <input
                  type="email"
                  value={contact.email}
                  onChange={(e) => updateContact(contact.id, { email: e.target.value })}
                  placeholder="name@company.com.bd"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3 h-3 text-emerald-600" /> Phone
                  </span>
                </label>
                <input
                  type="tel"
                  value={contact.phone}
                  onChange={(e) => updateContact(contact.id, { phone: e.target.value })}
                  placeholder="+880 17XX-XXXXXX"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle className="w-3 h-3 text-emerald-600" /> WhatsApp Number
                  </span>
                </label>
                <input
                  type="tel"
                  value={contact.whatsapp}
                  onChange={(e) => updateContact(contact.id, { whatsapp: e.target.value })}
                  placeholder="+880 17XX-XXXXXX"
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
