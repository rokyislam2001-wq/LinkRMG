import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { UserPlus, Building2, Globe2, Layers, Briefcase, Check } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('factory');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const roleOptions: { id: UserRole; title: string; desc: string; icon: any }[] = [
    {
      id: 'factory',
      title: 'Factory Owner / Manufacturer',
      desc: 'List garment production units, machinery, capabilities & receive RFQs.',
      icon: Building2
    },
    {
      id: 'buyer',
      title: 'Buyer / Importer / Buying House',
      desc: 'Source verified factories, compare specifications & publish RFQs.',
      icon: Globe2
    },
    {
      id: 'supplier',
      title: 'Supplier / Service Provider',
      desc: 'Promote fabric, yarn, buttons, zippers, machinery & testing services.',
      icon: Layers
    },
    {
      id: 'professional',
      title: 'RMG Professional / Job Seeker',
      desc: 'Browse garment careers and submit job applications to factories.',
      icon: Briefcase
    }
  ];

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await register({
      fullName,
      email,
      role,
      companyName,
      phone
    });
    setLoading(false);

    if (role === 'factory') navigate('/dashboard/factory');
    else if (role === 'buyer') navigate('/dashboard/buyer');
    else if (role === 'supplier') navigate('/dashboard/supplier');
    else navigate('/jobs');
  };

  return (
    <div className="bg-surface-muted min-h-screen py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-2xl w-full space-y-8">
        
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-xl bg-lime-accent text-rmg-900 flex items-center justify-center font-black text-xl shadow-sm">
              L
            </div>
            <span className="font-extrabold text-2xl tracking-tight text-gray-900">Loomatrix</span>
          </Link>
          <h2 className="text-2xl font-extrabold text-gray-900">
            Join Bangladesh's RMG Ecosystem
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Select your business type to access tailored tools and verified trade matching.
          </p>
        </div>

        <form onSubmit={handleRegister} className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-sm space-y-6 text-xs">
          {/* Role Selection Grid */}
          <div>
            <label className="block font-bold text-gray-700 uppercase tracking-wider mb-2">
              Select Your Role in the Supply Chain
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {roleOptions.map(opt => {
                const Icon = opt.icon;
                const isSelected = role === opt.id;
                return (
                  <div
                    key={opt.id}
                    onClick={() => setRole(opt.id)}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                      isSelected
                        ? 'border-rmg-800 bg-rmg-50/60 shadow-sm'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className={`p-2 rounded-xl shrink-0 ${isSelected ? 'bg-rmg-800 text-white' : 'bg-surface-muted text-gray-600'}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-gray-900 text-xs">{opt.title}</div>
                      <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">{opt.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Form Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                placeholder="e.g. Zahid Rahman"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Work Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Company / Factory Name
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={e => setCompanyName(e.target.value)}
                placeholder="e.g. BlueCraft Denim Mills Ltd."
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Phone Number / WhatsApp
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+880 1819-000000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-rmg-900 hover:bg-rmg-800 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            <UserPlus className="w-4 h-4 text-lime-accent" />
            <span>{loading ? 'Registering Account...' : 'Create Account & Open Portal'}</span>
          </button>

          <div className="text-center pt-2 text-xs text-gray-500">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-rmg-800 hover:underline">
              Sign In
            </Link>
          </div>
        </form>

      </div>
    </div>
  );
};
